/**
 * MCP Search Handlers
 *
 * Implements search capabilities:
 * - Full-text search (PostgreSQL FTS)
 * - Semantic search (pgvector) - Phase 3
 * - Hybrid search (combination) - Phase 3
 */

import { query } from '../database.js';
import { generateEmbedding } from '../services/embedding.js';

/**
 * Create search handlers
 * @param {Pool} db - Database connection pool
 * @returns {Object} Search handler functions
 */
export function createSearchHandlers(db) {
  /**
   * Full-text search using PostgreSQL FTS
   * Searches page titles, descriptions, and content
   */
  async function fulltext(req, res) {
    try {
      const { query: searchQuery, limit = 10, offset = 0 } = req.body;

      if (!searchQuery || typeof searchQuery !== 'string') {
        return res.status(400).json({
          error: {
            message: 'Search query is required',
            code: 'INVALID_QUERY'
          }
        });
      }

      // Sanitize and prepare search query for PostgreSQL FTS
      const tsQuery = searchQuery
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .join(' & ');

      // Perform full-text search
      // Note: This requires Wiki.js to have FTS indexes configured
      const result = await query(
        db,
        `SELECT
          p.id,
          p.path,
          p.title,
          p.description,
          p.content,
          p."contentType",
          p."createdAt",
          p."updatedAt",
          ts_rank_cd(
            to_tsvector('english', COALESCE(p.title, '') || ' ' || COALESCE(p.description, '') || ' ' || COALESCE(p.content, '')),
            to_tsquery('english', $1)
          ) as rank
        FROM pages p
        WHERE "isPublished" = true
          AND "isPrivate" = false
          AND to_tsvector('english', COALESCE(p.title, '') || ' ' || COALESCE(p.description, '') || ' ' || COALESCE(p.content, '')) @@ to_tsquery('english', $1)
        ORDER BY rank DESC, p."updatedAt" DESC
        LIMIT $2 OFFSET $3`,
        [tsQuery, limit, offset]
      );

      const results = result.rows.map(row => ({
        id: row.id,
        path: row.path,
        title: row.title,
        description: row.description,
        contentType: row.contentType,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        score: parseFloat(row.rank),
        // Include snippet of content
        snippet: row.content ? row.content.substring(0, 200) + '...' : null
      }));

      res.json({
        query: searchQuery,
        results,
        total: results.length,
        limit,
        offset
      });
    } catch (error) {
      console.error('Full-text search error:', error);
      res.status(500).json({
        error: {
          message: 'Search failed',
          code: 'SEARCH_ERROR',
          details: error.message
        }
      });
    }
  }

  /**
   * Semantic search using pgvector
   * Requires vectorization to be enabled (Phase 3)
   */
  async function semantic(req, res) {
    try {
      const { query: searchQuery, limit = 10, threshold = 0.7 } = req.body;

      if (!searchQuery || typeof searchQuery !== 'string') {
        return res.status(400).json({
          error: {
            message: 'Search query is required',
            code: 'INVALID_QUERY'
          }
        });
      }

      // Check if vector search is enabled
      if (process.env.VECTOR_ENABLED !== 'true') {
        return res.status(501).json({
          error: {
            message: 'Vector search is not enabled',
            code: 'FEATURE_NOT_ENABLED'
          }
        });
      }

      try {
        // 1. Generate embedding for search query
        const queryEmbedding = await generateEmbedding(searchQuery);

        // 2. Perform vector similarity search using cosine distance
        const result = await query(
          db,
          `WITH page_scores AS (
            SELECT
              pe.page_id,
              pe.content_type,
              pe.chunk_index,
              pe.content_text,
              pe.metadata,
              (1 - (pe.embedding <=> $1::vector)) as similarity
            FROM mcp.page_embeddings pe
            WHERE (1 - (pe.embedding <=> $1::vector)) >= $2
            ORDER BY pe.embedding <=> $1::vector
            LIMIT $3 * 3
          ),
          ranked_pages AS (
            SELECT
              ps.page_id,
              MAX(ps.similarity) as max_similarity,
              array_agg(
                json_build_object(
                  'content_type', ps.content_type,
                  'chunk_index', ps.chunk_index,
                  'content_text', ps.content_text,
                  'similarity', ps.similarity
                )
                ORDER BY ps.similarity DESC
              ) as matches
            FROM page_scores ps
            GROUP BY ps.page_id
            ORDER BY MAX(ps.similarity) DESC
            LIMIT $3
          )
          SELECT
            p.id,
            p.path,
            p.title,
            p.description,
            p."contentType",
            p."createdAt",
            p."updatedAt",
            rp.max_similarity as score,
            rp.matches
          FROM ranked_pages rp
          JOIN pages p ON p.id = rp.page_id
          WHERE p."isPublished" = true
            AND p."isPrivate" = false
          ORDER BY rp.max_similarity DESC`,
          [JSON.stringify(queryEmbedding), threshold, limit]
        );

        const results = result.rows.map(row => ({
          id: row.id,
          path: row.path,
          title: row.title,
          description: row.description,
          contentType: row.contentType,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
          score: parseFloat(row.score),
          matches: row.matches,
          // Include snippet from best match
          snippet: row.matches[0]?.content_text?.substring(0, 200) + '...'
        }));

        res.json({
          query: searchQuery,
          results,
          total: results.length,
          threshold,
          limit
        });
      } catch (embeddingError) {
        console.error('Embedding generation error:', embeddingError);
        return res.status(500).json({
          error: {
            message: 'Failed to generate embedding for search query',
            code: 'EMBEDDING_ERROR',
            details: embeddingError.message
          }
        });
      }
    } catch (error) {
      console.error('Semantic search error:', error);
      res.status(500).json({
        error: {
          message: 'Search failed',
          code: 'SEARCH_ERROR',
          details: error.message
        }
      });
    }
  }

  /**
   * Hybrid search combining full-text and vector search
   * Requires vectorization to be enabled (Phase 3)
   */
  async function hybrid(req, res) {
    try {
      const {
        query: searchQuery,
        limit = 10,
        offset = 0,
        weights = { vector: 0.6, keyword: 0.4 },
        threshold = 0.5
      } = req.body;

      if (!searchQuery || typeof searchQuery !== 'string') {
        return res.status(400).json({
          error: {
            message: 'Search query is required',
            code: 'INVALID_QUERY'
          }
        });
      }

      // Check if vector search is enabled
      if (process.env.VECTOR_ENABLED !== 'true') {
        return res.status(501).json({
          error: {
            message: 'Vector search is not enabled',
            code: 'FEATURE_NOT_ENABLED'
          }
        });
      }

      try {
        // Normalize weights
        const vectorWeight = weights.vector || 0.6;
        const keywordWeight = weights.keyword || 0.4;
        const totalWeight = vectorWeight + keywordWeight;
        const normalizedVectorWeight = vectorWeight / totalWeight;
        const normalizedKeywordWeight = keywordWeight / totalWeight;

        // 1. Generate embedding for search query
        const queryEmbedding = await generateEmbedding(searchQuery);

        // 2. Prepare FTS query
        const tsQuery = searchQuery
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .join(' & ');

        // 3. Perform hybrid search
        const result = await query(
          db,
          `WITH vector_scores AS (
            SELECT
              pe.page_id,
              MAX(1 - (pe.embedding <=> $1::vector)) as vector_score
            FROM mcp.page_embeddings pe
            WHERE (1 - (pe.embedding <=> $1::vector)) >= $4
            GROUP BY pe.page_id
          ),
          keyword_scores AS (
            SELECT
              p.id as page_id,
              ts_rank_cd(
                to_tsvector('english', COALESCE(p.title, '') || ' ' || COALESCE(p.description, '') || ' ' || COALESCE(p.content, '')),
                to_tsquery('english', $2)
              ) as keyword_score
            FROM pages p
            WHERE p."isPublished" = true
              AND p."isPrivate" = false
              AND to_tsvector('english', COALESCE(p.title, '') || ' ' || COALESCE(p.description, '') || ' ' || COALESCE(p.content, '')) @@ to_tsquery('english', $2)
          ),
          combined_scores AS (
            SELECT
              COALESCE(vs.page_id, ks.page_id) as page_id,
              COALESCE(vs.vector_score, 0) as vector_score,
              COALESCE(ks.keyword_score, 0) as keyword_score,
              ($5 * COALESCE(vs.vector_score, 0) + $6 * COALESCE(ks.keyword_score, 0)) as combined_score
            FROM vector_scores vs
            FULL OUTER JOIN keyword_scores ks ON vs.page_id = ks.page_id
            WHERE COALESCE(vs.vector_score, 0) > 0 OR COALESCE(ks.keyword_score, 0) > 0
          )
          SELECT
            p.id,
            p.path,
            p.title,
            p.description,
            p.content,
            p."contentType",
            p."createdAt",
            p."updatedAt",
            cs.vector_score,
            cs.keyword_score,
            cs.combined_score
          FROM combined_scores cs
          JOIN pages p ON p.id = cs.page_id
          ORDER BY cs.combined_score DESC, p."updatedAt" DESC
          LIMIT $7 OFFSET $8`,
          [
            JSON.stringify(queryEmbedding),
            tsQuery,
            limit * 2, // Get more vector results for better hybrid results
            threshold,
            normalizedVectorWeight,
            normalizedKeywordWeight,
            limit,
            offset
          ]
        );

        const results = result.rows.map(row => ({
          id: row.id,
          path: row.path,
          title: row.title,
          description: row.description,
          contentType: row.contentType,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
          scores: {
            combined: parseFloat(row.combined_score),
            vector: parseFloat(row.vector_score || 0),
            keyword: parseFloat(row.keyword_score || 0)
          },
          snippet: row.content ? row.content.substring(0, 200) + '...' : null
        }));

        res.json({
          query: searchQuery,
          results,
          total: results.length,
          weights: {
            vector: normalizedVectorWeight,
            keyword: normalizedKeywordWeight
          },
          limit,
          offset
        });
      } catch (embeddingError) {
        console.error('Embedding generation error:', embeddingError);
        return res.status(500).json({
          error: {
            message: 'Failed to generate embedding for search query',
            code: 'EMBEDDING_ERROR',
            details: embeddingError.message
          }
        });
      }
    } catch (error) {
      console.error('Hybrid search error:', error);
      res.status(500).json({
        error: {
          message: 'Search failed',
          code: 'SEARCH_ERROR',
          details: error.message
        }
      });
    }
  }

  return {
    fulltext,
    semantic,
    hybrid
  };
}
