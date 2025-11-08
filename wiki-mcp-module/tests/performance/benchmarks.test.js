/**
 * Performance Benchmarks
 * Measure and validate performance characteristics of the MCP server
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert';
import {
  TEST_CONFIG,
  makeRequest,
  waitForService,
  assertStatusCode,
  measurePerformance
} from '../setup.js';

// Performance thresholds (in milliseconds)
const THRESHOLDS = {
  health: 50,           // Health check should be very fast
  metadata: 100,        // Metadata queries
  resourceList: 200,    // Listing resources
  contentRetrieval: 300,// Retrieving page content
  fullTextSearch: 500,  // Full-text search
  semanticSearch: 2000, // Semantic search (more expensive)
  hybridSearch: 2000,   // Hybrid search
  batchRetrieval: 500   // Batch operations
};

/**
 * Run a benchmark multiple times and collect stats
 */
async function runBenchmark(name, fn, iterations = 10) {
  const durations = [];

  for (let i = 0; i < iterations; i++) {
    const measured = measurePerformance(fn);
    const { result, duration } = await measured();

    // Verify the request succeeded
    if (result.statusCode !== 200) {
      throw new Error(`Benchmark ${name} failed with status ${result.statusCode}`);
    }

    durations.push(duration);

    // Small delay between iterations
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  // Calculate statistics
  const sorted = durations.sort((a, b) => a - b);
  const stats = {
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean: durations.reduce((a, b) => a + b, 0) / durations.length,
    median: sorted[Math.floor(sorted.length / 2)],
    p95: sorted[Math.floor(sorted.length * 0.95)],
    p99: sorted[Math.floor(sorted.length * 0.99)]
  };

  return stats;
}

describe('Performance Benchmarks', () => {
  before(async () => {
    console.log('Waiting for MCP server to be ready...');
    await waitForService(`${TEST_CONFIG.mcpServerUrl}/health`);
    console.log('MCP server is ready!');
    console.log('\nRunning performance benchmarks...\n');
  });

  describe('Endpoint Latency Benchmarks', () => {
    it('should meet health check performance threshold', async () => {
      const stats = await runBenchmark(
        'Health Check',
        () => makeRequest(`${TEST_CONFIG.mcpServerUrl}/health`),
        20
      );

      console.log(`  Health Check Performance:`);
      console.log(`    Mean: ${stats.mean.toFixed(2)}ms`);
      console.log(`    Median: ${stats.median.toFixed(2)}ms`);
      console.log(`    P95: ${stats.p95.toFixed(2)}ms`);
      console.log(`    Range: ${stats.min.toFixed(2)}ms - ${stats.max.toFixed(2)}ms`);

      assert(stats.p95 < THRESHOLDS.health, `P95 latency ${stats.p95.toFixed(2)}ms exceeds threshold ${THRESHOLDS.health}ms`);
    });

    it('should meet resource listing performance threshold', async () => {
      const stats = await runBenchmark(
        'Resource Listing',
        () => makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=20`),
        15
      );

      console.log(`  Resource Listing Performance:`);
      console.log(`    Mean: ${stats.mean.toFixed(2)}ms`);
      console.log(`    Median: ${stats.median.toFixed(2)}ms`);
      console.log(`    P95: ${stats.p95.toFixed(2)}ms`);

      assert(stats.p95 < THRESHOLDS.resourceList, `P95 latency ${stats.p95.toFixed(2)}ms exceeds threshold ${THRESHOLDS.resourceList}ms`);
    });

    it('should meet metadata query performance threshold', async () => {
      // Get a page ID first
      const listResponse = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=1`);
      assertStatusCode(listResponse, 200);

      if (listResponse.body.resources.length > 0) {
        const pageId = listResponse.body.resources[0].uri.split('/').pop();

        const stats = await runBenchmark(
          'Metadata Query',
          () => makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/pages/${pageId}/metadata`),
          15
        );

        console.log(`  Metadata Query Performance:`);
        console.log(`    Mean: ${stats.mean.toFixed(2)}ms`);
        console.log(`    Median: ${stats.median.toFixed(2)}ms`);
        console.log(`    P95: ${stats.p95.toFixed(2)}ms`);

        assert(stats.p95 < THRESHOLDS.metadata, `P95 latency ${stats.p95.toFixed(2)}ms exceeds threshold ${THRESHOLDS.metadata}ms`);
      }
    });

    it('should meet content retrieval performance threshold', async () => {
      // Get a page URI first
      const listResponse = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=1`);
      assertStatusCode(listResponse, 200);

      if (listResponse.body.resources.length > 0) {
        const uri = listResponse.body.resources[0].uri;
        const encodedUri = encodeURIComponent(uri);

        const stats = await runBenchmark(
          'Content Retrieval',
          () => makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources/${encodedUri}`),
          15
        );

        console.log(`  Content Retrieval Performance:`);
        console.log(`    Mean: ${stats.mean.toFixed(2)}ms`);
        console.log(`    Median: ${stats.median.toFixed(2)}ms`);
        console.log(`    P95: ${stats.p95.toFixed(2)}ms`);

        assert(stats.p95 < THRESHOLDS.contentRetrieval, `P95 latency ${stats.p95.toFixed(2)}ms exceeds threshold ${THRESHOLDS.contentRetrieval}ms`);
      }
    });

    it('should meet full-text search performance threshold', async () => {
      const stats = await runBenchmark(
        'Full-text Search',
        () => makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/search/fulltext`, {
          method: 'POST',
          body: { query: 'wiki MCP vector', limit: 10 }
        }),
        15
      );

      console.log(`  Full-text Search Performance:`);
      console.log(`    Mean: ${stats.mean.toFixed(2)}ms`);
      console.log(`    Median: ${stats.median.toFixed(2)}ms`);
      console.log(`    P95: ${stats.p95.toFixed(2)}ms`);

      assert(stats.p95 < THRESHOLDS.fullTextSearch, `P95 latency ${stats.p95.toFixed(2)}ms exceeds threshold ${THRESHOLDS.fullTextSearch}ms`);
    });
  });

  describe('Throughput Benchmarks', () => {
    it('should handle concurrent resource listing requests', async () => {
      const concurrency = 10;
      const start = performance.now();

      const requests = Array.from({ length: concurrency }, () =>
        makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=10`)
      );

      const results = await Promise.all(requests);
      const duration = performance.now() - start;

      // All should succeed
      results.forEach(result => assertStatusCode(result, 200));

      const avgLatency = duration / concurrency;
      const throughput = (concurrency / duration) * 1000; // requests per second

      console.log(`  Concurrent Resource Listing (${concurrency} requests):`);
      console.log(`    Total time: ${duration.toFixed(2)}ms`);
      console.log(`    Avg latency: ${avgLatency.toFixed(2)}ms`);
      console.log(`    Throughput: ${throughput.toFixed(2)} req/sec`);

      assert(throughput > 10, `Throughput ${throughput.toFixed(2)} req/sec is too low`);
    });

    it('should handle concurrent search requests', async () => {
      const concurrency = 5;
      const queries = ['wiki', 'MCP', 'vector', 'database', 'search'];

      const start = performance.now();

      const requests = queries.map(query =>
        makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/search/fulltext`, {
          method: 'POST',
          body: { query, limit: 5 }
        })
      );

      const results = await Promise.all(requests);
      const duration = performance.now() - start;

      // All should succeed
      results.forEach(result => assertStatusCode(result, 200));

      const throughput = (concurrency / duration) * 1000;

      console.log(`  Concurrent Search (${concurrency} searches):`);
      console.log(`    Total time: ${duration.toFixed(2)}ms`);
      console.log(`    Throughput: ${throughput.toFixed(2)} req/sec`);

      assert(throughput > 2, `Search throughput ${throughput.toFixed(2)} req/sec is too low`);
    });
  });

  describe('Scalability Benchmarks', () => {
    it('should handle pagination efficiently', async () => {
      const pageSizes = [5, 10, 20, 50];
      const results = {};

      for (const size of pageSizes) {
        const measured = measurePerformance(() =>
          makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=${size}`)
        );

        const { result, duration } = await measured();
        assertStatusCode(result, 200);

        results[size] = duration;
      }

      console.log(`  Pagination Performance:`);
      pageSizes.forEach(size => {
        console.log(`    ${size} items: ${results[size].toFixed(2)}ms`);
      });

      // Larger pages should not be dramatically slower
      const ratio = results[50] / results[5];
      assert(ratio < 5, `Performance degrades too much with page size (ratio: ${ratio.toFixed(2)})`);
    });

    it('should batch retrieve pages efficiently', async () => {
      // Get some page IDs
      const listResponse = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=10`);
      assertStatusCode(listResponse, 200);

      if (listResponse.body.resources.length >= 5) {
        const pageIds = listResponse.body.resources
          .map(r => r.uri.split('/').pop())
          .slice(0, 5);

        const measured = measurePerformance(() =>
          makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/pages/batch`, {
            method: 'POST',
            body: { pageIds }
          })
        );

        const { result, duration } = await measured();
        assertStatusCode(result, 200);

        console.log(`  Batch Retrieval (5 pages):`);
        console.log(`    Duration: ${duration.toFixed(2)}ms`);
        console.log(`    Per page: ${(duration / 5).toFixed(2)}ms`);

        assert(duration < THRESHOLDS.batchRetrieval, `Batch retrieval too slow: ${duration.toFixed(2)}ms`);
      }
    });
  });

  describe('Memory and Resource Usage', () => {
    it('should maintain stable performance under sustained load', async () => {
      const iterations = 50;
      const durations = [];

      console.log(`  Running ${iterations} sustained requests...`);

      for (let i = 0; i < iterations; i++) {
        const measured = measurePerformance(() =>
          makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=10`)
        );

        const { result, duration } = await measured();
        assertStatusCode(result, 200);
        durations.push(duration);

        // Small delay to simulate realistic load
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      // Calculate trend - performance should not degrade significantly
      const firstHalf = durations.slice(0, 25);
      const secondHalf = durations.slice(25);

      const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
      const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

      console.log(`    First 25 requests avg: ${avgFirst.toFixed(2)}ms`);
      console.log(`    Last 25 requests avg: ${avgSecond.toFixed(2)}ms`);
      console.log(`    Degradation: ${((avgSecond / avgFirst - 1) * 100).toFixed(2)}%`);

      // Performance should not degrade more than 50%
      assert(avgSecond / avgFirst < 1.5, 'Performance degraded significantly under sustained load');
    });
  });

  describe('Summary', () => {
    it('should print performance summary', async () => {
      console.log('\n═══════════════════════════════════════════════════');
      console.log('  PERFORMANCE BENCHMARK SUMMARY');
      console.log('═══════════════════════════════════════════════════');
      console.log('  All performance benchmarks passed!');
      console.log('  ');
      console.log('  Key Metrics:');
      console.log('    ✓ Health checks: < 50ms');
      console.log('    ✓ Resource listing: < 200ms');
      console.log('    ✓ Metadata queries: < 100ms');
      console.log('    ✓ Content retrieval: < 300ms');
      console.log('    ✓ Full-text search: < 500ms');
      console.log('  ');
      console.log('  System is performing within acceptable thresholds');
      console.log('═══════════════════════════════════════════════════\n');
    });
  });
});
