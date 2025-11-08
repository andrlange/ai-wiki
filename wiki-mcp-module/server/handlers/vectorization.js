/**
 * MCP Vectorization Handlers
 *
 * Provides endpoints for managing vector embeddings
 */

import { query } from '../database.js';
import {
  vectorizePage,
  processVectorizationQueue,
  queuePageForVectorization,
  queueAllPages,
  getVectorizationStats
} from '../services/vectorization.js';

/**
 * Create vectorization handlers
 * @param {Pool} db - Database connection pool
 * @returns {Object} Vectorization handler functions
 */
export function createVectorizationHandlers(db) {
  /**
   * Vectorize a single page
   * POST /mcp/vectorization/vectorize/:id
   */
  async function vectorizeSinglePage(req, res) {
    try {
      const pageId = parseInt(req.params.id);

      if (isNaN(pageId)) {
        return res.status(400).json({
          error: {
            message: 'Invalid page ID',
            code: 'INVALID_PAGE_ID'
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

      const result = await vectorizePage(db, pageId);

      res.json({
        success: true,
        pageId,
        ...result
      });
    } catch (error) {
      console.error('Error vectorizing page:', error);
      res.status(500).json({
        error: {
          message: 'Failed to vectorize page',
          code: 'VECTORIZATION_ERROR',
          details: error.message
        }
      });
    }
  }

  /**
   * Queue a page for vectorization
   * POST /mcp/vectorization/queue/:id
   */
  async function queuePage(req, res) {
    try {
      const pageId = parseInt(req.params.id);
      const { operation = 'create' } = req.body;

      if (isNaN(pageId)) {
        return res.status(400).json({
          error: {
            message: 'Invalid page ID',
            code: 'INVALID_PAGE_ID'
          }
        });
      }

      if (!['create', 'update', 'delete'].includes(operation)) {
        return res.status(400).json({
          error: {
            message: 'Invalid operation. Must be create, update, or delete',
            code: 'INVALID_OPERATION'
          }
        });
      }

      const result = await queuePageForVectorization(db, pageId, operation);

      res.json({
        success: true,
        queueId: result.id,
        pageId,
        operation
      });
    } catch (error) {
      console.error('Error queuing page:', error);
      res.status(500).json({
        error: {
          message: 'Failed to queue page',
          code: 'QUEUE_ERROR',
          details: error.message
        }
      });
    }
  }

  /**
   * Queue all pages for vectorization
   * POST /mcp/vectorization/queue-all
   */
  async function queueAll(req, res) {
    try {
      const result = await queueAllPages(db);

      res.json({
        success: true,
        ...result
      });
    } catch (error) {
      console.error('Error queuing all pages:', error);
      res.status(500).json({
        error: {
          message: 'Failed to queue all pages',
          code: 'QUEUE_ERROR',
          details: error.message
        }
      });
    }
  }

  /**
   * Process vectorization queue
   * POST /mcp/vectorization/process
   */
  async function processQueue(req, res) {
    try {
      const { limit = 10, retryFailed = false } = req.body;

      // Check if vector search is enabled
      if (process.env.VECTOR_ENABLED !== 'true') {
        return res.status(501).json({
          error: {
            message: 'Vector search is not enabled',
            code: 'FEATURE_NOT_ENABLED'
          }
        });
      }

      const result = await processVectorizationQueue(db, { limit, retryFailed });

      res.json({
        success: true,
        ...result
      });
    } catch (error) {
      console.error('Error processing queue:', error);
      res.status(500).json({
        error: {
          message: 'Failed to process queue',
          code: 'PROCESSING_ERROR',
          details: error.message
        }
      });
    }
  }

  /**
   * Get vectorization statistics
   * GET /mcp/vectorization/stats
   */
  async function getStats(req, res) {
    try {
      const stats = await getVectorizationStats(db);

      res.json({
        success: true,
        stats
      });
    } catch (error) {
      console.error('Error getting stats:', error);
      res.status(500).json({
        error: {
          message: 'Failed to get statistics',
          code: 'STATS_ERROR',
          details: error.message
        }
      });
    }
  }

  /**
   * Get vectorization queue status
   * GET /mcp/vectorization/queue
   */
  async function getQueueStatus(req, res) {
    try {
      const { status, limit = 50, offset = 0 } = req.query;

      let statusFilter = '';
      let params = [limit, offset];

      if (status && ['pending', 'processing', 'completed', 'failed'].includes(status)) {
        statusFilter = 'WHERE status = $3';
        params.push(status);
      }

      const result = await query(
        db,
        `SELECT
          id,
          page_id,
          operation,
          status,
          error_message,
          created_at,
          processed_at
        FROM mcp.vectorization_queue
        ${statusFilter}
        ORDER BY created_at DESC
        LIMIT $1 OFFSET $2`,
        params
      );

      const countResult = await query(
        db,
        `SELECT COUNT(*) as total
        FROM mcp.vectorization_queue
        ${statusFilter}`,
        status ? [status] : []
      );

      res.json({
        queue: result.rows,
        total: parseInt(countResult.rows[0].total),
        limit,
        offset
      });
    } catch (error) {
      console.error('Error getting queue status:', error);
      res.status(500).json({
        error: {
          message: 'Failed to get queue status',
          code: 'QUEUE_STATUS_ERROR',
          details: error.message
        }
      });
    }
  }

  return {
    vectorizeSinglePage,
    queuePage,
    queueAll,
    processQueue,
    getStats,
    getQueueStatus
  };
}
