/**
 * Test Setup and Configuration
 * Common utilities and setup for all tests
 */

import { before, after } from 'node:test';
import http from 'node:http';

// Test configuration
export const TEST_CONFIG = {
  mcpServerUrl: process.env.TEST_MCP_URL || 'http://localhost:3001',
  wikiServerUrl: process.env.TEST_WIKI_URL || 'http://localhost:3000',
  dbConfig: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.POSTGRES_DB || 'wiki',
    user: process.env.POSTGRES_USER || 'wikijs',
    password: process.env.POSTGRES_PASSWORD || 'wikijs_dev_password_change_in_prod'
  },
  timeout: 30000
};

/**
 * Make HTTP request helper
 */
export async function makeRequest(url, options = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const reqOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port,
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      }
    };

    const req = http.request(reqOptions, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = data ? JSON.parse(data) : null;
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: parsed,
            rawBody: data
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: null,
            rawBody: data
          });
        }
      });
    });

    req.on('error', reject);

    if (options.body) {
      req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
    }

    req.end();
  });
}

/**
 * Wait for service to be ready
 */
export async function waitForService(url, maxRetries = 30, delay = 1000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await makeRequest(url);
      if (response.statusCode === 200) {
        return true;
      }
    } catch (e) {
      // Service not ready yet
    }
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  throw new Error(`Service at ${url} did not become ready`);
}

/**
 * Create test page helper
 */
export async function createTestPage(title, content, locale = 'en') {
  const mutation = {
    query: `mutation Page {
      pages {
        create(
          content: ${JSON.stringify(content)}
          description: "Test page"
          editor: "markdown"
          isPublished: true
          isPrivate: false
          locale: ${JSON.stringify(locale)}
          path: ${JSON.stringify(`test-${Date.now()}`)}
          tags: ["test"]
          title: ${JSON.stringify(title)}
        ) {
          responseResult {
            succeeded
            errorCode
            message
          }
          page {
            id
            path
            title
          }
        }
      }
    }`
  };

  const response = await makeRequest(`${TEST_CONFIG.wikiServerUrl}/graphql`, {
    method: 'POST',
    body: mutation
  });

  return response.body?.data?.pages?.create?.page;
}

/**
 * Cleanup test pages
 */
export async function cleanupTestPages(pageIds) {
  // Implementation would delete test pages
  // For now, we'll keep test pages for manual inspection
}

/**
 * Measure performance
 */
export function measurePerformance(fn) {
  return async function(...args) {
    const start = performance.now();
    const result = await fn(...args);
    const duration = performance.now() - start;
    return { result, duration };
  };
}

/**
 * Assert helpers
 */
export function assertStatusCode(response, expected, message) {
  if (response.statusCode !== expected) {
    throw new Error(
      message || `Expected status ${expected}, got ${response.statusCode}: ${response.rawBody}`
    );
  }
}

export function assertHasProperty(obj, property, message) {
  if (!(property in obj)) {
    throw new Error(
      message || `Expected object to have property '${property}', but it was missing. Object: ${JSON.stringify(obj)}`
    );
  }
}

export function assertArrayLength(arr, expectedLength, message) {
  if (!Array.isArray(arr)) {
    throw new Error(message || `Expected an array, got ${typeof arr}`);
  }
  if (arr.length !== expectedLength) {
    throw new Error(
      message || `Expected array length ${expectedLength}, got ${arr.length}`
    );
  }
}

export function assertGreaterThan(actual, expected, message) {
  if (actual <= expected) {
    throw new Error(
      message || `Expected ${actual} to be greater than ${expected}`
    );
  }
}

export function assertLessThan(actual, expected, message) {
  if (actual >= expected) {
    throw new Error(
      message || `Expected ${actual} to be less than ${expected}`
    );
  }
}
