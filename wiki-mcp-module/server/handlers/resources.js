/**
 * MCP Resource Handlers
 *
 * Implements MCP resource protocol for wiki content
 * Resources represent wiki pages and content that can be accessed by AI assistants
 */

import { query } from '../database.js';

/**
 * Create resource handlers
 * @param {Pool} db - Database connection pool
 * @returns {Object} Resource handler functions
 */
export function createResourceHandlers(db) {
  /**
   * List all available resources
   * Returns a list of wiki pages formatted as MCP resources
   */
  async function list(req, res) {
    try {
      // Get pagination parameters
      const limit = parseInt(req.query.limit) || 100;
      const offset = parseInt(req.query.offset) || 0;

      // Query all pages from Wiki.js
      const result = await query(
        db,
        `SELECT
          id,
          path,
          title,
          description,
          "createdAt",
          "updatedAt",
          "isPublished",
          "isPrivate"
        FROM pages
        WHERE "isPublished" = true
          AND "isPrivate" = false
        ORDER BY "updatedAt" DESC
        LIMIT $1 OFFSET $2`,
        [limit, offset]
      );

      // Get total count
      const countResult = await query(
        db,
        `SELECT COUNT(*) as total
        FROM pages
        WHERE "isPublished" = true
          AND "isPrivate" = false`
      );

      const total = parseInt(countResult.rows[0].total);

      // Format as MCP resources
      const resources = result.rows.map(page => ({
        uri: `wiki://pages/${page.id}`,
        name: page.title,
        description: page.description || `Wiki page: ${page.title}`,
        mimeType: 'text/markdown',
        metadata: {
          id: page.id,
          path: page.path,
          createdAt: page.createdAt,
          updatedAt: page.updatedAt
        }
      }));

      res.json({
        resources,
        pagination: {
          total,
          limit,
          offset,
          hasMore: (offset + limit) < total
        }
      });
    } catch (error) {
      console.error('Error listing resources:', error);
      res.status(500).json({
        error: {
          message: 'Failed to list resources',
          code: 'RESOURCE_LIST_ERROR'
        }
      });
    }
  }

  /**
   * Read a specific resource by URI
   * URI format: wiki://pages/{id} or wiki://pages/{path}
   */
  async function read(req, res) {
    try {
      const uri = req.params.uri;

      // Parse URI
      if (!uri.startsWith('wiki://pages/')) {
        return res.status(400).json({
          error: {
            message: 'Invalid resource URI format',
            code: 'INVALID_URI'
          }
        });
      }

      const identifier = uri.replace('wiki://pages/', '');

      // Try to get page by ID or path
      let result;
      if (/^\d+$/.test(identifier)) {
        // Numeric ID
        result = await query(
          db,
          `SELECT
            id, path, title, description, content, "contentType",
            "createdAt", "updatedAt", "authorId", "isPublished", "isPrivate"
          FROM pages
          WHERE id = $1 AND "isPublished" = true AND "isPrivate" = false`,
          [parseInt(identifier)]
        );
      } else {
        // Path
        result = await query(
          db,
          `SELECT
            id, path, title, description, content, "contentType",
            "createdAt", "updatedAt", "authorId", "isPublished", "isPrivate"
          FROM pages
          WHERE path = $1 AND "isPublished" = true AND "isPrivate" = false`,
          [identifier]
        );
      }

      if (result.rows.length === 0) {
        return res.status(404).json({
          error: {
            message: 'Resource not found',
            code: 'RESOURCE_NOT_FOUND'
          }
        });
      }

      const page = result.rows[0];

      // Return resource with content
      res.json({
        uri: `wiki://pages/${page.id}`,
        name: page.title,
        description: page.description || `Wiki page: ${page.title}`,
        mimeType: page.contentType === 'markdown' ? 'text/markdown' : 'text/html',
        content: page.content,
        metadata: {
          id: page.id,
          path: page.path,
          contentType: page.contentType,
          createdAt: page.createdAt,
          updatedAt: page.updatedAt,
          authorId: page.authorId
        }
      });
    } catch (error) {
      console.error('Error reading resource:', error);
      res.status(500).json({
        error: {
          message: 'Failed to read resource',
          code: 'RESOURCE_READ_ERROR'
        }
      });
    }
  }

  /**
   * Get full page content by ID
   */
  async function getPageContent(req, res) {
    try {
      const pageId = parseInt(req.params.id);

      const result = await query(
        db,
        `SELECT
          id, path, title, description, content, "contentType",
          "createdAt", "updatedAt", "authorId", "isPublished", "isPrivate"
        FROM pages
        WHERE id = $1`,
        [pageId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          error: {
            message: 'Page not found',
            code: 'PAGE_NOT_FOUND'
          }
        });
      }

      const page = result.rows[0];

      // Check if page is accessible
      if (!page.isPublished || page.isPrivate) {
        return res.status(403).json({
          error: {
            message: 'Page is not accessible',
            code: 'PAGE_NOT_ACCESSIBLE'
          }
        });
      }

      res.json({
        id: page.id,
        path: page.path,
        title: page.title,
        description: page.description,
        content: page.content,
        contentType: page.contentType,
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
        authorId: page.authorId
      });
    } catch (error) {
      console.error('Error getting page content:', error);
      res.status(500).json({
        error: {
          message: 'Failed to get page content',
          code: 'PAGE_CONTENT_ERROR'
        }
      });
    }
  }

  /**
   * Batch retrieve multiple pages
   */
  async function getBatchPages(req, res) {
    try {
      const { ids } = req.body;

      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({
          error: {
            message: 'Invalid request: ids must be a non-empty array',
            code: 'INVALID_REQUEST'
          }
        });
      }

      // Limit batch size
      if (ids.length > 50) {
        return res.status(400).json({
          error: {
            message: 'Batch size too large (max 50)',
            code: 'BATCH_TOO_LARGE'
          }
        });
      }

      // Get all pages
      const result = await query(
        db,
        `SELECT
          id, path, title, description, content, "contentType",
          "createdAt", "updatedAt", "authorId", "isPublished", "isPrivate"
        FROM pages
        WHERE id = ANY($1)
          AND "isPublished" = true
          AND "isPrivate" = false`,
        [ids]
      );

      const pages = result.rows.map(page => ({
        id: page.id,
        path: page.path,
        title: page.title,
        description: page.description,
        content: page.content,
        contentType: page.contentType,
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
        authorId: page.authorId
      }));

      res.json({
        pages,
        requested: ids.length,
        found: pages.length
      });
    } catch (error) {
      console.error('Error in batch retrieve:', error);
      res.status(500).json({
        error: {
          message: 'Failed to retrieve pages',
          code: 'BATCH_RETRIEVE_ERROR'
        }
      });
    }
  }

  return {
    list,
    read,
    getPageContent,
    getBatchPages
  };
}
