/**
 * AI-Wiki MCP Server
 *
 * Model Context Protocol server for Wiki.js integration
 * Provides AI assistants with access to wiki content via MCP protocol
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createDatabaseConnection } from './database.js';
import { createResourceHandlers } from './handlers/resources.js';
import { createSearchHandlers } from './handlers/search.js';
import { createStructureHandlers } from './handlers/structure.js';
import { createVectorizationHandlers } from './handlers/vectorization.js';
import { authMiddleware } from './middleware/auth.js';

// Load environment variables
dotenv.config({ path: '../.env' });

const app = express();
const PORT = process.env.MCP_PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'wiki-mcp-server',
    version: '0.1.0',
    timestamp: new Date().toISOString()
  });
});

// MCP Protocol Implementation
// Based on: https://modelcontextprotocol.io/docs

/**
 * MCP Server Information
 * Returns server capabilities and metadata
 */
app.get('/mcp', (req, res) => {
  res.json({
    protocol: 'mcp',
    version: '0.1.0',
    server: {
      name: 'wiki-mcp-server',
      version: '0.1.0'
    },
    capabilities: {
      resources: {
        list: true,
        read: true,
        subscribe: false // WebSocket support - Phase 3
      },
      tools: {
        list: false, // Not implemented yet
        call: false
      },
      prompts: {
        list: false, // Not implemented yet
        get: false
      }
    },
    features: {
      vectorSearch: process.env.VECTOR_ENABLED === 'true',
      fullTextSearch: true,
      structureNavigation: true
    }
  });
});

// Initialize database connection
let db;
try {
  db = await createDatabaseConnection();
  console.log('✓ Database connection established');
} catch (error) {
  console.error('✗ Failed to connect to database:', error.message);
  process.exit(1);
}

// Register MCP handlers
const resourceHandlers = createResourceHandlers(db);
const searchHandlers = createSearchHandlers(db);
const structureHandlers = createStructureHandlers(db);
const vectorizationHandlers = createVectorizationHandlers(db);

/**
 * MCP Resources Endpoints
 * Resources are the primary way to expose wiki content
 */

// List all available resources
app.get('/mcp/resources', authMiddleware, resourceHandlers.list);

// Read a specific resource by URI
app.get('/mcp/resources/:uri(*)', authMiddleware, resourceHandlers.read);

/**
 * MCP Structure Endpoints
 * Provide navigation and hierarchy information
 */

// Get wiki structure/navigation tree
app.get('/mcp/structure', authMiddleware, structureHandlers.getStructure);

// Get page metadata
app.get('/mcp/pages/:id/metadata', authMiddleware, structureHandlers.getPageMetadata);

/**
 * MCP Search Endpoints
 * Enable various search capabilities
 */

// Full-text search (traditional)
app.post('/mcp/search/fulltext', authMiddleware, searchHandlers.fulltext);

// Semantic search (vector-based) - returns error if not enabled
app.post('/mcp/search/semantic', authMiddleware, searchHandlers.semantic);

// Hybrid search (combines fulltext and semantic) - returns error if not enabled
app.post('/mcp/search/hybrid', authMiddleware, searchHandlers.hybrid);

/**
 * MCP Content Access Endpoints
 * Direct access to page content
 */

// Get full page content
app.get('/mcp/pages/:id/content', authMiddleware, resourceHandlers.getPageContent);

// Batch retrieve multiple pages
app.post('/mcp/pages/batch', authMiddleware, resourceHandlers.getBatchPages);

/**
 * MCP Vectorization Endpoints
 * Manage vector embeddings and background processing
 */

// Get vectorization statistics
app.get('/mcp/vectorization/stats', authMiddleware, vectorizationHandlers.getStats);

// Get queue status
app.get('/mcp/vectorization/queue', authMiddleware, vectorizationHandlers.getQueueStatus);

// Vectorize a single page immediately
app.post('/mcp/vectorization/vectorize/:id', authMiddleware, vectorizationHandlers.vectorizeSinglePage);

// Queue a page for vectorization
app.post('/mcp/vectorization/queue/:id', authMiddleware, vectorizationHandlers.queuePage);

// Queue all pages for vectorization
app.post('/mcp/vectorization/queue-all', authMiddleware, vectorizationHandlers.queueAll);

// Process vectorization queue
app.post('/mcp/vectorization/process', authMiddleware, vectorizationHandlers.processQueue);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal server error',
      code: err.code || 'INTERNAL_ERROR'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: {
      message: 'Endpoint not found',
      code: 'NOT_FOUND'
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║  AI-Wiki MCP Server                                         ║
╟────────────────────────────────────────────────────────────╢
║  Status:  Running ✓                                         ║
║  Port:    ${PORT}                                              ║
║  Vector:  ${process.env.VECTOR_ENABLED === 'true' ? 'Enabled ✓' : 'Disabled ✗'}                                      ║
║  Auth:    ${process.env.MCP_AUTH_TYPE || 'API Key'}                                          ║
╟────────────────────────────────────────────────────────────╢
║  Endpoints:                                                 ║
║    GET  /health                                             ║
║    GET  /mcp                                                ║
║    GET  /mcp/resources                                      ║
║    GET  /mcp/resources/:uri                                 ║
║    GET  /mcp/structure                                      ║
║    GET  /mcp/pages/:id/metadata                             ║
║    GET  /mcp/pages/:id/content                              ║
║    POST /mcp/pages/batch                                    ║
║    POST /mcp/search/fulltext                                ║
${process.env.VECTOR_ENABLED === 'true' ? '║    POST /mcp/search/semantic                                ║\n║    POST /mcp/search/hybrid                                  ║\n║  Vectorization:                                             ║\n║    GET  /mcp/vectorization/stats                            ║\n║    GET  /mcp/vectorization/queue                            ║\n║    POST /mcp/vectorization/vectorize/:id                    ║\n║    POST /mcp/vectorization/queue/:id                        ║\n║    POST /mcp/vectorization/queue-all                        ║\n║    POST /mcp/vectorization/process                          ║' : ''}
╚════════════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await db.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('\nSIGINT received, shutting down gracefully...');
  await db.end();
  process.exit(0);
});
