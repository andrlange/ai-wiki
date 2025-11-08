/**
 * Vectorization Service
 *
 * Handles the process of converting wiki pages into vector embeddings
 * and storing them in the database
 */

import { query } from '../database.js';
import { generateEmbedding, chunkText } from './embedding.js';

/**
 * Vectorize a single page
 * @param {Object} db - Database connection pool
 * @param {number} pageId - Page ID to vectorize
 * @returns {Promise<Object>} Vectorization result
 */
export async function vectorizePage(db, pageId) {
  try {
    // Fetch page content
    const result = await query(
      db,
      `SELECT
        id,
        path,
        title,
        description,
        content,
        "contentType"
      FROM pages
      WHERE id = $1
        AND "isPublished" = true
        AND "isPrivate" = false`,
      [pageId]
    );

    if (result.rows.length === 0) {
      throw new Error(`Page ${pageId} not found or not accessible`);
    }

    const page = result.rows[0];

    // Delete existing embeddings for this page
    await query(
      db,
      'DELETE FROM mcp.page_embeddings WHERE page_id = $1',
      [pageId]
    );

    const embeddings = [];

    // 1. Vectorize title
    if (page.title) {
      try {
        const titleEmbedding = await generateEmbedding(page.title);
        await query(
          db,
          `INSERT INTO mcp.page_embeddings
            (page_id, chunk_index, content_type, content_text, embedding, metadata)
          VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            pageId,
            0,
            'title',
            page.title,
            JSON.stringify(titleEmbedding),
            JSON.stringify({ path: page.path })
          ]
        );
        embeddings.push({ type: 'title', success: true });
      } catch (error) {
        console.error(`Failed to vectorize title for page ${pageId}:`, error.message);
        embeddings.push({ type: 'title', success: false, error: error.message });
      }
    }

    // 2. Vectorize description (metadata)
    if (page.description) {
      try {
        const descEmbedding = await generateEmbedding(page.description);
        await query(
          db,
          `INSERT INTO mcp.page_embeddings
            (page_id, chunk_index, content_type, content_text, embedding, metadata)
          VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            pageId,
            0,
            'metadata',
            page.description,
            JSON.stringify(descEmbedding),
            JSON.stringify({ path: page.path, field: 'description' })
          ]
        );
        embeddings.push({ type: 'metadata', success: true });
      } catch (error) {
        console.error(`Failed to vectorize description for page ${pageId}:`, error.message);
        embeddings.push({ type: 'metadata', success: false, error: error.message });
      }
    }

    // 3. Vectorize content (with chunking)
    if (page.content) {
      const chunks = chunkText(page.content);
      console.log(`Chunked page ${pageId} into ${chunks.length} chunks`);

      for (const chunk of chunks) {
        try {
          const chunkEmbedding = await generateEmbedding(chunk.text);
          await query(
            db,
            `INSERT INTO mcp.page_embeddings
              (page_id, chunk_index, content_type, content_text, embedding, metadata)
            VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              pageId,
              chunk.index,
              'full_page',
              chunk.text,
              JSON.stringify(chunkEmbedding),
              JSON.stringify({
                path: page.path,
                chunk_start: chunk.start,
                chunk_end: chunk.end,
                total_chunks: chunks.length
              })
            ]
          );
          embeddings.push({ type: 'full_page', chunk: chunk.index, success: true });
        } catch (error) {
          console.error(`Failed to vectorize chunk ${chunk.index} for page ${pageId}:`, error.message);
          embeddings.push({
            type: 'full_page',
            chunk: chunk.index,
            success: false,
            error: error.message
          });
        }
      }
    }

    return {
      pageId,
      success: true,
      embeddings,
      totalEmbeddings: embeddings.filter(e => e.success).length
    };
  } catch (error) {
    console.error(`Error vectorizing page ${pageId}:`, error);
    throw error;
  }
}

/**
 * Process vectorization queue
 * Processes pending items in the vectorization queue
 * @param {Object} db - Database connection pool
 * @param {Object} options - Processing options
 * @returns {Promise<Object>} Processing results
 */
export async function processVectorizationQueue(db, options = {}) {
  const {
    limit = 10,
    retryFailed = false
  } = options;

  // Get pending items from queue
  const queueItems = await query(
    db,
    `SELECT id, page_id, operation
     FROM mcp.vectorization_queue
     WHERE status = 'pending' OR (status = 'failed' AND $2)
     ORDER BY created_at ASC
     LIMIT $1`,
    [limit, retryFailed]
  );

  const results = {
    processed: 0,
    succeeded: 0,
    failed: 0,
    errors: []
  };

  for (const item of queueItems.rows) {
    try {
      // Mark as processing
      await query(
        db,
        `UPDATE mcp.vectorization_queue
         SET status = 'processing'
         WHERE id = $1`,
        [item.id]
      );

      if (item.operation === 'delete') {
        // Delete embeddings
        await query(
          db,
          'DELETE FROM mcp.page_embeddings WHERE page_id = $1',
          [item.page_id]
        );
      } else {
        // Create or update embeddings
        await vectorizePage(db, item.page_id);
      }

      // Mark as completed
      await query(
        db,
        `UPDATE mcp.vectorization_queue
         SET status = 'completed', processed_at = NOW()
         WHERE id = $1`,
        [item.id]
      );

      results.processed++;
      results.succeeded++;
    } catch (error) {
      console.error(`Failed to process queue item ${item.id}:`, error);

      // Mark as failed
      await query(
        db,
        `UPDATE mcp.vectorization_queue
         SET status = 'failed', error_message = $2, processed_at = NOW()
         WHERE id = $1`,
        [item.id, error.message]
      );

      results.processed++;
      results.failed++;
      results.errors.push({
        queueId: item.id,
        pageId: item.page_id,
        error: error.message
      });
    }
  }

  return results;
}

/**
 * Queue a page for vectorization
 * @param {Object} db - Database connection pool
 * @param {number} pageId - Page ID to queue
 * @param {string} operation - Operation type ('create', 'update', 'delete')
 * @returns {Promise<Object>} Queue entry
 */
export async function queuePageForVectorization(db, pageId, operation = 'create') {
  const result = await query(
    db,
    `INSERT INTO mcp.vectorization_queue (page_id, operation, status)
     VALUES ($1, $2, 'pending')
     ON CONFLICT (page_id) WHERE status = 'pending'
     DO UPDATE SET operation = $2, created_at = NOW()
     RETURNING id`,
    [pageId, operation]
  );

  return result.rows[0];
}

/**
 * Vectorize all pages
 * Adds all published, non-private pages to the vectorization queue
 * @param {Object} db - Database connection pool
 * @returns {Promise<Object>} Number of pages queued
 */
export async function queueAllPages(db) {
  const result = await query(
    db,
    `INSERT INTO mcp.vectorization_queue (page_id, operation, status)
     SELECT id, 'create', 'pending'
     FROM pages
     WHERE "isPublished" = true AND "isPrivate" = false
     ON CONFLICT DO NOTHING
     RETURNING id`
  );

  return {
    queued: result.rows.length
  };
}

/**
 * Get vectorization statistics
 * @param {Object} db - Database connection pool
 * @returns {Promise<Object>} Statistics
 */
export async function getVectorizationStats(db) {
  const embeddingStats = await query(
    db,
    'SELECT * FROM mcp.embedding_stats'
  );

  const queueStats = await query(
    db,
    `SELECT
      status,
      COUNT(*) as count
     FROM mcp.vectorization_queue
     GROUP BY status`
  );

  const totalPages = await query(
    db,
    `SELECT COUNT(*) as count
     FROM pages
     WHERE "isPublished" = true AND "isPrivate" = false`
  );

  const vectorizedPages = await query(
    db,
    `SELECT COUNT(DISTINCT page_id) as count
     FROM mcp.page_embeddings`
  );

  return {
    embeddings: embeddingStats.rows,
    queue: queueStats.rows.reduce((acc, row) => {
      acc[row.status] = parseInt(row.count);
      return acc;
    }, {}),
    totalPages: parseInt(totalPages.rows[0]?.count || 0),
    vectorizedPages: parseInt(vectorizedPages.rows[0]?.count || 0)
  };
}
