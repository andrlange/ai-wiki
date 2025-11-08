/**
 * Database Connection Module
 *
 * Manages PostgreSQL connection to Wiki.js database
 */

import pg from 'pg';
const { Pool } = pg;

/**
 * Create database connection pool
 * @returns {Pool} PostgreSQL connection pool
 */
export async function createDatabaseConnection() {
  const pool = new Pool({
    host: process.env.DB_HOST || 'postgres',
    port: process.env.DB_PORT || 5432,
    database: process.env.POSTGRES_DB || 'wiki',
    user: process.env.POSTGRES_USER || 'wikijs',
    password: process.env.POSTGRES_PASSWORD || 'changeme',
    max: 20, // Maximum number of clients in the pool
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });

  // Test connection
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    client.release();
    console.log('Database connection test successful:', result.rows[0].now);
  } catch (error) {
    console.error('Database connection test failed:', error);
    throw error;
  }

  return pool;
}

/**
 * Execute a query with error handling
 * @param {Pool} pool - Database pool
 * @param {string} text - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise<Object>} Query result
 */
export async function query(pool, text, params = []) {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Query executed', { text: text.substring(0, 50), duration, rows: result.rowCount });
    return result;
  } catch (error) {
    console.error('Query error', { text, error: error.message });
    throw error;
  }
}
