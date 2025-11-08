/**
 * MCP Structure Handlers
 *
 * Provides wiki structure, navigation, and hierarchy information
 */

import { query } from '../database.js';

/**
 * Create structure handlers
 * @param {Pool} db - Database connection pool
 * @returns {Object} Structure handler functions
 */
export function createStructureHandlers(db) {
  /**
   * Get wiki structure/navigation tree
   * Returns hierarchical representation of wiki pages
   */
  async function getStructure(req, res) {
    try {
      // Get all published, non-private pages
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
        ORDER BY path ASC`
      );

      const pages = result.rows;

      // Build hierarchy from paths
      const root = { children: {} };

      pages.forEach(page => {
        const parts = page.path.split('/').filter(Boolean);
        let current = root;

        parts.forEach((part, index) => {
          if (!current.children[part]) {
            current.children[part] = {
              name: part,
              children: {},
              pages: []
            };
          }

          // If this is the last part, add the page
          if (index === parts.length - 1) {
            current.children[part].pages.push({
              id: page.id,
              path: page.path,
              title: page.title,
              description: page.description,
              createdAt: page.createdAt,
              updatedAt: page.updatedAt
            });
          }

          current = current.children[part];
        });
      });

      // Convert to array format
      function convertToArray(node) {
        const result = [];
        for (const [name, data] of Object.entries(node.children)) {
          const item = {
            name,
            pages: data.pages,
            children: convertToArray(data)
          };
          result.push(item);
        }
        return result;
      }

      const hierarchy = convertToArray(root);

      // Get statistics
      const stats = {
        totalPages: pages.length,
        lastUpdated: pages.length > 0 ? pages[0].updatedAt : null
      };

      res.json({
        hierarchy,
        stats,
        pages: pages.map(p => ({
          id: p.id,
          path: p.path,
          title: p.title
        }))
      });
    } catch (error) {
      console.error('Error getting structure:', error);
      res.status(500).json({
        error: {
          message: 'Failed to get wiki structure',
          code: 'STRUCTURE_ERROR'
        }
      });
    }
  }

  /**
   * Get page metadata (without content)
   * Useful for checking page information without fetching full content
   */
  async function getPageMetadata(req, res) {
    try {
      const pageId = parseInt(req.params.id);

      const result = await query(
        db,
        `SELECT
          p.id,
          p.path,
          p.title,
          p.description,
          p."contentType",
          p."createdAt",
          p."updatedAt",
          p."isPublished",
          p."isPrivate",
          p."authorId",
          p."creatorId",
          p."editorKey",
          p."localeCode",
          u.name as "authorName",
          u.email as "authorEmail"
        FROM pages p
        LEFT JOIN users u ON p."authorId" = u.id
        WHERE p.id = $1`,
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

      // Get page tags
      const tagsResult = await query(
        db,
        `SELECT t.tag
        FROM pageTags pt
        JOIN tags t ON pt."tagId" = t.id
        WHERE pt."pageId" = $1`,
        [pageId]
      );

      const tags = tagsResult.rows.map(r => r.tag);

      res.json({
        id: page.id,
        path: page.path,
        title: page.title,
        description: page.description,
        contentType: page.contentType,
        createdAt: page.createdAt,
        updatedAt: page.updatedAt,
        isPublished: page.isPublished,
        isPrivate: page.isPrivate,
        author: {
          id: page.authorId,
          name: page.authorName,
          email: page.authorEmail
        },
        tags,
        locale: page.localeCode,
        editor: page.editorKey
      });
    } catch (error) {
      console.error('Error getting page metadata:', error);
      res.status(500).json({
        error: {
          message: 'Failed to get page metadata',
          code: 'METADATA_ERROR'
        }
      });
    }
  }

  return {
    getStructure,
    getPageMetadata
  };
}
