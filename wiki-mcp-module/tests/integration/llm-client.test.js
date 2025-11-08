/**
 * LLM Client Integration Tests
 * Tests that simulate how an LLM/AI client would interact with the MCP server
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert';
import {
  TEST_CONFIG,
  makeRequest,
  waitForService,
  assertStatusCode,
  assertHasProperty,
  measurePerformance
} from '../setup.js';

describe('LLM Client Integration Tests', () => {
  before(async () => {
    console.log('Waiting for MCP server to be ready...');
    await waitForService(`${TEST_CONFIG.mcpServerUrl}/health`);
    console.log('MCP server is ready!');
  });

  describe('Discovery Workflow', () => {
    it('should discover available resources', async () => {
      // Step 1: LLM asks "What resources are available?"
      const response = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources`);

      assertStatusCode(response, 200);
      assertHasProperty(response.body, 'resources');
      assert(Array.isArray(response.body.resources), 'Should return resource list');

      console.log(`  Found ${response.body.resources.length} resources`);
    });

    it('should get wiki structure for navigation', async () => {
      // Step 2: LLM asks "What is the structure of the wiki?"
      const response = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/structure`);

      assertStatusCode(response, 200);
      assertHasProperty(response.body, 'hierarchy');
      assert(Array.isArray(response.body.hierarchy), 'Should return navigation hierarchy');

      console.log(`  Wiki has ${response.body.hierarchy.length} top-level sections`);
    });
  });

  describe('Content Retrieval Workflow', () => {
    it('should search and retrieve relevant content', async () => {
      // Step 1: LLM searches for relevant content
      const searchResponse = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/search/fulltext`, {
        method: 'POST',
        body: { query: 'MCP', limit: 3 }
      });

      assertStatusCode(searchResponse, 200);
      assertHasProperty(searchResponse.body, 'results');

      if (searchResponse.body.results.length > 0) {
        console.log(`  Found ${searchResponse.body.results.length} search results`);

        // Step 2: LLM retrieves the first result
        const firstResult = searchResponse.body.results[0];
        const pageId = firstResult.id || firstResult.uri?.split('/').pop();

        if (pageId) {
          const contentResponse = await makeRequest(
            `${TEST_CONFIG.mcpServerUrl}/mcp/resources/${encodeURIComponent('wiki://pages/' + pageId)}`
          );

          assertStatusCode(contentResponse, 200);
          assertHasProperty(contentResponse.body, 'content');
          console.log(`  Retrieved content: ${contentResponse.body.name}`);
        }
      }
    });

    it('should batch retrieve multiple related pages', async () => {
      // LLM wants to read multiple related pages at once
      const listResponse = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=3`);
      assertStatusCode(listResponse, 200);

      if (listResponse.body.resources.length > 1) {
        const pageIds = listResponse.body.resources
          .map(r => r.uri.split('/').pop())
          .slice(0, 3);

        const batchResponse = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/pages/batch`, {
          method: 'POST',
          body: { ids: pageIds }
        });

        assertStatusCode(batchResponse, 200);
        assertHasProperty(batchResponse.body, 'pages');
        console.log(`  Retrieved ${batchResponse.body.pages.length} pages in batch`);
      }
    });
  });

  describe('Question Answering Workflow', () => {
    it('should find answer to specific question using semantic search', async () => {
      // LLM asks: "How do I set up local embeddings?"
      const response = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/search/semantic`, {
        method: 'POST',
        body: {
          query: 'How to configure local embeddings with Ollama',
          limit: 5
        }
      });

      // Semantic search may not be enabled
      if (response.statusCode === 200) {
        assertHasProperty(response.body, 'results');
        console.log(`  Semantic search found ${response.body.results.length} relevant pages`);

        if (response.body.results.length > 0) {
          const topResult = response.body.results[0];
          console.log(`  Top result: ${topResult.title || topResult.name}`);
          if (topResult.score) {
            console.log(`  Relevance score: ${topResult.score.toFixed(4)}`);
          }
        }
      } else {
        console.log('  Semantic search not available, skipping');
      }
    });

    it('should use hybrid search for best results', async () => {
      // LLM uses hybrid search for balanced keyword + semantic results
      const response = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/search/hybrid`, {
        method: 'POST',
        body: {
          query: 'vector database configuration',
          limit: 5
        }
      });

      // Hybrid search may not be enabled
      if (response.statusCode === 200) {
        assertHasProperty(response.body, 'results');
        console.log(`  Hybrid search found ${response.body.results.length} results`);

        if (response.body.results.length > 0 && response.body.results[0].score) {
          console.log(`  Score range: ${response.body.results[0].score.toFixed(4)} - ${response.body.results[response.body.results.length - 1].score.toFixed(4)}`);
        }
      } else {
        console.log('  Hybrid search not available, skipping');
      }
    });
  });

  describe('Context Building Workflow', () => {
    it('should gather context for a complex question', async () => {
      // LLM needs to build context across multiple pages

      // Step 1: Find relevant pages
      const searchResponse = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/search/fulltext`, {
        method: 'POST',
        body: { query: 'MCP Ollama vector', limit: 5 }
      });

      assertStatusCode(searchResponse, 200);

      if (searchResponse.body.results.length > 0) {
        // Step 2: Get metadata for all results
        const pageIds = searchResponse.body.results
          .map(r => r.id || r.uri?.split('/').pop())
          .filter(Boolean);

        if (pageIds.length > 0) {
          // Step 3: Retrieve content for relevant pages
          const batchResponse = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/pages/batch`, {
            method: 'POST',
            body: { ids: pageIds.slice(0, 3) }
          });

          assertStatusCode(batchResponse, 200);
          console.log(`  Built context from ${batchResponse.body.pages.length} pages`);

          // Calculate total context size
          const totalChars = batchResponse.body.pages.reduce(
            (sum, page) => sum + (page.content?.length || 0),
            0
          );
          console.log(`  Total context size: ${totalChars} characters`);
        }
      }
    });
  });

  describe('Performance for LLM Use Cases', () => {
    it('should respond quickly for discovery', async () => {
      const measured = measurePerformance(() =>
        makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=10`)
      );

      const { result, duration } = await measured();

      assertStatusCode(result, 200);
      console.log(`  Discovery latency: ${duration.toFixed(2)}ms`);

      // Discovery should be fast (< 500ms for acceptable LLM experience)
      assert(duration < 500, `Discovery took ${duration.toFixed(2)}ms, should be < 500ms`);
    });

    it('should respond quickly for search', async () => {
      const measured = measurePerformance(() =>
        makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/search/fulltext`, {
          method: 'POST',
          body: { query: 'wiki', limit: 10 }
        })
      );

      const { result, duration } = await measured();

      assertStatusCode(result, 200);
      console.log(`  Search latency: ${duration.toFixed(2)}ms`);

      // Search should be reasonably fast (< 1000ms)
      assert(duration < 1000, `Search took ${duration.toFixed(2)}ms, should be < 1000ms`);
    });

    it('should handle concurrent requests efficiently', async () => {
      // Simulate LLM making multiple concurrent requests
      const requests = [
        makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=5`),
        makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/structure`),
        makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/search/fulltext`, {
          method: 'POST',
          body: { query: 'test', limit: 5 }
        })
      ];

      const start = performance.now();
      const results = await Promise.all(requests);
      const duration = performance.now() - start;

      // All requests should succeed
      results.forEach(result => {
        assertStatusCode(result, 200);
      });

      console.log(`  3 concurrent requests completed in ${duration.toFixed(2)}ms`);

      // Concurrent execution should be faster than sequential
      assert(duration < 2000, 'Concurrent requests should complete reasonably fast');
    });
  });

  describe('Error Recovery', () => {
    it('should provide helpful error messages', async () => {
      // LLM makes a request with invalid parameter
      const response = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/pages/99999/metadata`);

      assert(response.statusCode >= 400, 'Should return error status');

      if (response.body && response.body.error) {
        const errorMsg = response.body.error.message || response.body.error;
        console.log(`  Error message: ${errorMsg}`);
        assert(typeof errorMsg === 'string' && errorMsg.length > 0, 'Error should include message');
      }
    });

    it('should handle malformed queries gracefully', async () => {
      const response = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/search/fulltext`, {
        method: 'POST',
        body: { /* missing query */ }
      });

      assert(response.statusCode >= 400, 'Should return error for malformed request');
    });
  });

  describe('Pagination Handling', () => {
    it('should allow LLM to page through large result sets', async () => {
      // Get first page
      const page1 = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=5&offset=0`);
      assertStatusCode(page1, 200);

      const total = page1.body.pagination?.total || 0;
      if (total > 5) {
        // Get second page
        const page2 = await makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/resources?limit=5&offset=5`);
        assertStatusCode(page2, 200);

        console.log(`  Paged through ${total} total resources`);

        // Pages should be different
        if (page1.body.resources.length > 0 && page2.body.resources.length > 0) {
          const firstIds = page1.body.resources.map(r => r.uri);
          const secondIds = page2.body.resources.map(r => r.uri);

          assert(
            !firstIds.some(id => secondIds.includes(id)),
            'Pagination should return different results'
          );
        }
      }
    });
  });
});
