#!/usr/bin/env node

/**
 * Manual Vectorization Script
 *
 * Manually triggers vectorization of all wiki pages.
 * Useful for:
 * - Initial setup and bulk vectorization
 * - Testing embedding generation
 * - Immediate updates without waiting for scheduled job
 * - Recovery after embedding configuration changes
 *
 * Usage:
 *   node scripts/manual-vectorization.js [options]
 *
 * Options:
 *   --queue-only     Queue pages without processing
 *   --process-only   Process existing queue without adding new pages
 *   --page-id=123    Vectorize a specific page by ID
 *   --batch-size=10  Number of pages to process per batch (default: 10)
 *   --wait           Wait for processing to complete
 *   --stats          Show vectorization statistics
 */

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { createDatabaseConnection } from '../wiki-mcp-module/server/database.js';
import {
  queueAllPages,
  queuePageForVectorization,
  processVectorizationQueue,
  getVectorizationStats,
  vectorizePage
} from '../wiki-mcp-module/server/services/vectorization.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: resolve(__dirname, '../.env') });

// Parse command-line arguments
const args = process.argv.slice(2);
const options = {
  queueOnly: args.includes('--queue-only'),
  processOnly: args.includes('--process-only'),
  wait: args.includes('--wait'),
  stats: args.includes('--stats'),
  pageId: args.find(arg => arg.startsWith('--page-id='))?.split('=')[1],
  batchSize: parseInt(args.find(arg => arg.startsWith('--batch-size='))?.split('=')[1] || '10')
};

let db;

/**
 * Display help message
 */
function showHelp() {
  console.log(`
Manual Vectorization Script

Usage:
  node scripts/manual-vectorization.js [options]

Options:
  --queue-only         Queue all pages without processing
  --process-only       Process existing queue without adding new pages
  --page-id=ID         Vectorize a specific page by ID
  --batch-size=N       Number of pages to process per batch (default: 10)
  --wait              Wait for processing to complete before exiting
  --stats             Show current vectorization statistics
  --help              Show this help message

Examples:
  # Queue all pages and process immediately
  node scripts/manual-vectorization.js

  # Queue all pages but don't process (let worker handle it)
  node scripts/manual-vectorization.js --queue-only

  # Process existing queue
  node scripts/manual-vectorization.js --process-only

  # Vectorize specific page
  node scripts/manual-vectorization.js --page-id=42

  # Queue and wait for completion
  node scripts/manual-vectorization.js --wait

  # Show statistics
  node scripts/manual-vectorization.js --stats
`);
}

/**
 * Show vectorization statistics
 */
async function showStats() {
  const stats = await getVectorizationStats(db);

  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║  Vectorization Statistics                                  ║');
  console.log('╟────────────────────────────────────────────────────────────╢');
  console.log(`║  Total Pages:        ${stats.totalPages.toString().padEnd(35)}║`);
  console.log(`║  Vectorized Pages:   ${stats.vectorizedPages.toString().padEnd(35)}║`);
  console.log(`║  Coverage:           ${stats.coverage.padEnd(35)}║`);
  console.log('╟────────────────────────────────────────────────────────────╢');
  console.log('║  Queue Status:                                             ║');
  console.log(`║    Pending:          ${stats.queueStats.pending.toString().padEnd(35)}║`);
  console.log(`║    Processing:       ${stats.queueStats.processing.toString().padEnd(35)}║`);
  console.log(`║    Completed:        ${stats.queueStats.completed.toString().padEnd(35)}║`);
  console.log(`║    Failed:           ${stats.queueStats.failed.toString().padEnd(35)}║`);
  console.log('╟────────────────────────────────────────────────────────────╢');
  console.log('║  Embeddings by Type:                                       ║');

  if (stats.embeddingsByType && stats.embeddingsByType.length > 0) {
    stats.embeddingsByType.forEach(row => {
      const label = `    ${row.content_type}:`;
      console.log(`║  ${label.padEnd(54)}${row.count.toString().padStart(5)} ║`);
    });
  } else {
    console.log('║    (no embeddings generated yet)                           ║');
  }

  console.log('╚════════════════════════════════════════════════════════════╝');
}

/**
 * Queue all pages
 */
async function queuePages() {
  console.log('Queuing all pages for vectorization...');
  const startTime = Date.now();

  const result = await queueAllPages(db);
  const duration = Date.now() - startTime;

  console.log(`✓ Queued ${result.queued} pages (${duration}ms)`);

  if (result.skipped > 0) {
    console.log(`  (${result.skipped} pages already in queue)`);
  }

  return result;
}

/**
 * Process the queue
 */
async function processQueue(batchSize = 10) {
  console.log(`Processing vectorization queue (batch size: ${batchSize})...`);

  let totalProcessed = 0;
  let totalSucceeded = 0;
  let totalFailed = 0;
  let iteration = 0;

  while (true) {
    iteration++;
    const startTime = Date.now();

    const result = await processVectorizationQueue(db, {
      limit: batchSize,
      retryFailed: false
    });

    const duration = Date.now() - startTime;

    if (result.processed === 0) {
      console.log('✓ Queue empty - processing complete');
      break;
    }

    totalProcessed += result.processed;
    totalSucceeded += result.succeeded;
    totalFailed += result.failed;

    console.log(`  Batch ${iteration}: processed ${result.processed} items (${result.succeeded} succeeded, ${result.failed} failed) in ${duration}ms`);

    if (result.errors.length > 0) {
      result.errors.forEach(err => {
        console.error(`    ✗ Page ${err.pageId}: ${err.error}`);
      });
    }

    // Brief pause between batches
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.log('');
  console.log(`Summary: ${totalProcessed} total items processed`);
  console.log(`  ✓ Succeeded: ${totalSucceeded}`);
  if (totalFailed > 0) {
    console.log(`  ✗ Failed: ${totalFailed}`);
  }

  return { totalProcessed, totalSucceeded, totalFailed };
}

/**
 * Vectorize a specific page
 */
async function vectorizeSpecificPage(pageId) {
  console.log(`Vectorizing page ${pageId}...`);
  const startTime = Date.now();

  try {
    const result = await vectorizePage(db, parseInt(pageId));
    const duration = Date.now() - startTime;

    console.log(`✓ Successfully vectorized page ${pageId} (${duration}ms)`);
    console.log(`  Generated ${result.embeddings} embeddings`);

    return result;
  } catch (error) {
    console.error(`✗ Failed to vectorize page ${pageId}:`, error.message);
    throw error;
  }
}

/**
 * Main execution
 */
async function main() {
  // Show help if requested
  if (args.includes('--help') || args.includes('-h')) {
    showHelp();
    process.exit(0);
  }

  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║  Manual Vectorization Script                               ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');

  try {
    // Connect to database
    console.log('Connecting to database...');
    db = await createDatabaseConnection();
    console.log('✓ Database connected');
    console.log('');

    // Check if vector search is enabled
    if (process.env.VECTOR_ENABLED !== 'true') {
      console.error('✗ Vector search is not enabled');
      console.error('  Set VECTOR_ENABLED=true in your .env file');
      process.exit(1);
    }

    // Handle different operations
    if (options.stats) {
      // Show statistics
      await showStats();
    } else if (options.pageId) {
      // Vectorize specific page
      await vectorizeSpecificPage(options.pageId);
    } else if (options.processOnly) {
      // Process existing queue only
      await processQueue(options.batchSize);
    } else if (options.queueOnly) {
      // Queue pages only
      await queuePages();
      console.log('');
      console.log('Pages queued. Use --process-only to process them, or let the worker handle it.');
    } else {
      // Default: queue and process
      console.log('Starting full vectorization...');
      console.log('');

      await queuePages();
      console.log('');

      if (options.wait) {
        await processQueue(options.batchSize);
      } else {
        console.log('Pages queued. Use --wait to process immediately, or let the worker handle it.');
      }
    }

    console.log('');
    console.log('✓ Done');

  } catch (error) {
    console.error('');
    console.error('✗ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    if (db) {
      await db.end();
    }
  }
}

// Run the script
main();
