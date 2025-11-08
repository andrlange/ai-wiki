/**
 * Vectorization Background Worker
 *
 * Continuously processes the vectorization queue in the background
 * Can be run as a separate process or scheduled as a cron job
 */

import dotenv from 'dotenv';
import { createDatabaseConnection } from '../database.js';
import { processVectorizationQueue } from '../services/vectorization.js';

// Load environment variables
dotenv.config({ path: '../../.env' });

// Configuration
const POLL_INTERVAL_MS = parseInt(process.env.VECTORIZATION_POLL_INTERVAL || '30000'); // 30 seconds
const BATCH_SIZE = parseInt(process.env.VECTORIZATION_BATCH_SIZE || '5');
const RETRY_FAILED = process.env.VECTORIZATION_RETRY_FAILED === 'true';

let isShuttingDown = false;
let db;

/**
 * Main worker loop
 */
async function startWorker() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║  Vectorization Background Worker                            ║');
  console.log('╟────────────────────────────────────────────────────────────╢');
  console.log(`║  Poll Interval: ${POLL_INTERVAL_MS}ms (${POLL_INTERVAL_MS / 1000}s)                              ║`);
  console.log(`║  Batch Size:    ${BATCH_SIZE}                                            ║`);
  console.log(`║  Retry Failed:  ${RETRY_FAILED ? 'Yes' : 'No '}                                           ║`);
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');

  try {
    // Connect to database
    db = await createDatabaseConnection();
    console.log('✓ Database connection established');

    // Check if vector search is enabled
    if (process.env.VECTOR_ENABLED !== 'true') {
      console.error('✗ Vector search is not enabled (VECTOR_ENABLED=false)');
      console.error('  Please set VECTOR_ENABLED=true in your .env file');
      process.exit(1);
    }

    console.log('✓ Vector search enabled');
    console.log('');
    console.log('Worker started. Processing queue...');
    console.log('Press Ctrl+C to stop gracefully.');
    console.log('');

    // Start processing loop
    while (!isShuttingDown) {
      try {
        const startTime = Date.now();

        // Process queue
        const result = await processVectorizationQueue(db, {
          limit: BATCH_SIZE,
          retryFailed: RETRY_FAILED
        });

        const duration = Date.now() - startTime;

        // Log results
        if (result.processed > 0) {
          console.log(`[${new Date().toISOString()}] Processed ${result.processed} items:`);
          console.log(`  ✓ Succeeded: ${result.succeeded}`);
          if (result.failed > 0) {
            console.log(`  ✗ Failed:    ${result.failed}`);
            result.errors.forEach(err => {
              console.log(`    - Page ${err.pageId}: ${err.error}`);
            });
          }
          console.log(`  Duration: ${duration}ms`);
        } else {
          // Queue is empty
          console.log(`[${new Date().toISOString()}] Queue empty, waiting...`);
        }

        // Wait before next poll
        if (!isShuttingDown) {
          await sleep(POLL_INTERVAL_MS);
        }
      } catch (error) {
        console.error(`[${new Date().toISOString()}] Error processing queue:`, error);
        console.error('  Waiting before retry...');

        // Wait longer on error
        if (!isShuttingDown) {
          await sleep(POLL_INTERVAL_MS * 2);
        }
      }
    }

    console.log('Worker stopped.');
  } catch (error) {
    console.error('✗ Failed to start worker:', error);
    process.exit(1);
  }
}

/**
 * Sleep helper
 * @param {number} ms - Milliseconds to sleep
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Graceful shutdown handler
 */
async function shutdown() {
  if (isShuttingDown) {
    return; // Already shutting down
  }

  isShuttingDown = true;
  console.log('');
  console.log('Shutting down gracefully...');

  try {
    if (db) {
      await db.end();
      console.log('✓ Database connection closed');
    }
  } catch (error) {
    console.error('✗ Error during shutdown:', error);
  }

  console.log('Goodbye!');
  process.exit(0);
}

// Register shutdown handlers
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
  shutdown();
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled rejection at:', promise, 'reason:', reason);
  shutdown();
});

// Start the worker
startWorker().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
