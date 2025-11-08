/**
 * Daily Embedding Scheduler
 *
 * Runs at 9 PM every day to queue all wiki pages for re-vectorization.
 * This ensures embeddings stay up-to-date with any manual changes or corrections.
 */

import cron from 'node-cron';
import dotenv from 'dotenv';
import { createDatabaseConnection } from '../database.js';
import { queueAllPages, getVectorizationStats } from '../services/vectorization.js';

// Load environment variables
dotenv.config({ path: '../../.env' });

// Environment configuration
const SCHEDULE_TIME = process.env.EMBEDDING_SCHEDULE_TIME || '0 21 * * *'; // Default: 9 PM daily
const TIMEZONE = process.env.TZ || 'UTC';

let db;
let schedulerTask;

/**
 * Queue all pages for re-vectorization
 */
async function queueAllPagesForUpdate() {
  const startTime = Date.now();
  console.log('[Scheduler] Starting daily embedding update job...');

  try {
    // Get current stats before queuing
    const statsBefore = await getVectorizationStats(db);
    console.log('[Scheduler] Current stats:', {
      totalPages: statsBefore.totalPages,
      vectorizedPages: statsBefore.vectorizedPages,
      queuePending: statsBefore.queueStats.pending
    });

    // Queue all pages
    const result = await queueAllPages(db);

    const duration = Date.now() - startTime;
    console.log(`[Scheduler] Successfully queued ${result.queued} pages for vectorization (${duration}ms)`);

    // Get updated stats
    const statsAfter = await getVectorizationStats(db);
    console.log('[Scheduler] Updated queue stats:', {
      pending: statsAfter.queueStats.pending,
      processing: statsAfter.queueStats.processing,
      completed: statsAfter.queueStats.completed,
      failed: statsAfter.queueStats.failed
    });

    return result;
  } catch (error) {
    console.error('[Scheduler] Failed to queue pages:', error);
    throw error;
  }
}

/**
 * Start the scheduler
 */
async function startScheduler() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║  Daily Embedding Scheduler                                 ║');
  console.log('╟────────────────────────────────────────────────────────────╢');
  console.log(`║  Schedule:  ${SCHEDULE_TIME.padEnd(47)}║`);
  console.log(`║  Timezone:  ${TIMEZONE.padEnd(47)}║`);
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

    // Parse and validate cron expression
    if (!cron.validate(SCHEDULE_TIME)) {
      console.error(`✗ Invalid cron expression: ${SCHEDULE_TIME}`);
      process.exit(1);
    }

    console.log(`✓ Schedule validated: ${SCHEDULE_TIME}`);

    // Create scheduled task
    schedulerTask = cron.schedule(SCHEDULE_TIME, async () => {
      console.log('');
      console.log('═'.repeat(60));
      console.log(`Scheduled job triggered at ${new Date().toISOString()}`);
      console.log('═'.repeat(60));

      try {
        await queueAllPagesForUpdate();
        console.log('✓ Daily embedding update completed successfully');
      } catch (error) {
        console.error('✗ Daily embedding update failed:', error);
      }

      console.log('═'.repeat(60));
      console.log('');
    }, {
      scheduled: true,
      timezone: TIMEZONE
    });

    console.log('');
    console.log('✓ Scheduler started successfully');
    console.log(`  Next run: ${getNextScheduledTime()}`);
    console.log('');
    console.log('Press Ctrl+C to stop gracefully.');
    console.log('');

  } catch (error) {
    console.error('✗ Failed to start scheduler:', error);
    process.exit(1);
  }
}

/**
 * Get next scheduled run time
 */
function getNextScheduledTime() {
  // Parse cron to estimate next run
  const now = new Date();
  const [minute, hour] = SCHEDULE_TIME.split(' ');

  const next = new Date(now);
  next.setHours(parseInt(hour) || 21, parseInt(minute) || 0, 0, 0);

  // If time has passed today, schedule for tomorrow
  if (next <= now) {
    next.setDate(next.getDate() + 1);
  }

  return next.toISOString();
}

/**
 * Graceful shutdown
 */
async function shutdown() {
  console.log('');
  console.log('Shutting down gracefully...');

  try {
    if (schedulerTask) {
      schedulerTask.stop();
      console.log('✓ Cron task stopped');
    }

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

// Start the scheduler
startScheduler().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
