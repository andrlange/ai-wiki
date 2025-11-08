# Testing Guide

This document describes the comprehensive testing strategy for the AI-Wiki project, including integration tests, LLM client tests, and performance benchmarks.

## Overview

The AI-Wiki testing suite consists of three main categories:

1. **Integration Tests** - Verify MCP endpoints work correctly
2. **LLM Client Tests** - Simulate real-world LLM/AI client interactions
3. **Performance Benchmarks** - Measure and validate performance characteristics

All tests use Node.js's built-in test runner (available in Node.js 18+), requiring no additional testing framework dependencies.

## Quick Start

```bash
# Run all tests
npm test

# Run only integration tests
npm run test:integration

# Run only performance benchmarks
npm run test:performance

# Run tests with coverage
npm run test:coverage

# Watch mode (re-run tests on file changes)
npm run test:watch
```

## Test Structure

```
wiki-mcp-module/
├── tests/
│   ├── setup.js                      # Common test utilities and helpers
│   ├── integration/
│   │   ├── mcp-endpoints.test.js     # MCP endpoint integration tests
│   │   └── llm-client.test.js        # LLM client workflow tests
│   └── performance/
│       └── benchmarks.test.js        # Performance benchmarks
```

## Integration Tests

### MCP Endpoints (`tests/integration/mcp-endpoints.test.js`)

Tests all MCP protocol endpoints for correctness:

- **Health and Status**: Verify server health and info endpoints
- **Resource Listing**: Test resource discovery and pagination
- **Resource Retrieval**: Fetch specific resources by URI
- **Page Metadata**: Retrieve page metadata efficiently
- **Structure**: Get wiki navigation hierarchy
- **Search**: Full-text, semantic, and hybrid search
- **Batch Operations**: Retrieve multiple pages at once
- **Error Handling**: Validate error responses

**Example:**
```bash
npm run test:integration
```

**What it tests:**
- HTTP status codes (200, 400, 404, etc.)
- Response structure and required fields
- Pagination behavior
- Error handling and messages
- Data integrity

### LLM Client Tests (`tests/integration/llm-client.test.js`)

Simulates realistic LLM/AI client workflows:

- **Discovery**: Finding available resources
- **Content Retrieval**: Searching and fetching relevant pages
- **Question Answering**: Using semantic search to answer questions
- **Context Building**: Gathering context across multiple pages
- **Performance**: Ensuring acceptable latency for LLM use cases
- **Error Recovery**: Handling errors gracefully
- **Pagination**: Navigating large result sets

**Example:**
```bash
npm run test:integration
```

**Workflows tested:**
1. **Discovery Workflow**
   - List available resources
   - Get wiki structure

2. **Content Retrieval Workflow**
   - Search for content
   - Retrieve specific pages
   - Batch retrieve multiple pages

3. **Question Answering Workflow**
   - Semantic search for relevant content
   - Hybrid search for best results

4. **Context Building Workflow**
   - Find multiple relevant pages
   - Build comprehensive context

## Performance Benchmarks

### Benchmarks (`tests/performance/benchmarks.test.js`)

Measures and validates performance characteristics:

#### Performance Thresholds

| Operation | P95 Threshold | Purpose |
|-----------|--------------|---------|
| Health check | < 50ms | Quick liveness check |
| Metadata query | < 100ms | Fast page info retrieval |
| Resource listing | < 200ms | Discovery performance |
| Content retrieval | < 300ms | Page content access |
| Full-text search | < 500ms | Keyword search |
| Semantic search | < 2000ms | AI-powered search |
| Hybrid search | < 2000ms | Combined search |

#### Benchmark Categories

1. **Endpoint Latency**
   - Measures P50, P95, P99 latency for each endpoint
   - Validates against performance thresholds
   - Runs multiple iterations for statistical accuracy

2. **Throughput**
   - Tests concurrent request handling
   - Measures requests per second
   - Validates system can handle realistic load

3. **Scalability**
   - Tests pagination performance
   - Batch operation efficiency
   - Validates performance doesn't degrade with data size

4. **Sustained Load**
   - 50+ request sustained load test
   - Detects memory leaks and performance degradation
   - Validates system stability

**Example:**
```bash
npm run test:performance
```

**Output:**
```
Health Check Performance:
  Mean: 8.45ms
  Median: 7.92ms
  P95: 12.34ms
  Range: 6.23ms - 15.67ms

Resource Listing Performance:
  Mean: 45.67ms
  Median: 43.21ms
  P95: 67.89ms

[... more benchmarks ...]

═══════════════════════════════════════════════════
  PERFORMANCE BENCHMARK SUMMARY
═══════════════════════════════════════════════════
  All performance benchmarks passed!

  Key Metrics:
    ✓ Health checks: < 50ms
    ✓ Resource listing: < 200ms
    ✓ Metadata queries: < 100ms
    ✓ Content retrieval: < 300ms
    ✓ Full-text search: < 500ms

  System is performing within acceptable thresholds
═══════════════════════════════════════════════════
```

## Test Utilities

### Helper Functions (`tests/setup.js`)

Common utilities for all tests:

```javascript
import {
  TEST_CONFIG,          // Test configuration
  makeRequest,          // HTTP request helper
  waitForService,       // Wait for service readiness
  createTestPage,       // Create test wiki pages
  measurePerformance,   // Performance measurement wrapper
  assertStatusCode,     // Assert HTTP status
  assertHasProperty,    // Assert object property exists
  assertGreaterThan,    // Assert numeric comparison
  assertLessThan        // Assert numeric comparison
} from './tests/setup.js';
```

### Configuration

Test configuration via environment variables:

```bash
# MCP server URL
TEST_MCP_URL=http://localhost:3001

# Wiki server URL
TEST_WIKI_URL=http://localhost:3000

# Database connection
DB_HOST=localhost
DB_PORT=5432
POSTGRES_DB=wiki
POSTGRES_USER=wikijs
POSTGRES_PASSWORD=wikijs_dev_password_change_in_prod
```

## Running Tests

### Prerequisites

1. Start the Docker environment:
   ```bash
   docker compose up -d
   ```

2. Wait for services to be ready:
   ```bash
   curl http://localhost:3001/health
   ```

3. Ensure test pages exist:
   ```bash
   node scripts/create-pages-api.js
   ```

### Run All Tests

```bash
cd wiki-mcp-module
npm test
```

### Run Specific Test Suites

```bash
# Integration tests only
npm run test:integration

# Performance benchmarks only
npm run test:performance

# Run with coverage reporting
npm run test:coverage
```

### Run Individual Test Files

```bash
# Specific test file
node --test tests/integration/mcp-endpoints.test.js

# Specific test with verbose output
node --test --test-reporter=spec tests/integration/llm-client.test.js
```

### Continuous Testing

```bash
# Watch mode - re-run tests on file changes
npm run test:watch
```

## Writing New Tests

### Example Integration Test

```javascript
import { describe, it } from 'node:test';
import assert from 'node:assert';
import { TEST_CONFIG, makeRequest, assertStatusCode } from '../setup.js';

describe('My New Feature', () => {
  it('should do something useful', async () => {
    const response = await makeRequest(
      `${TEST_CONFIG.mcpServerUrl}/mcp/my-endpoint`,
      {
        method: 'POST',
        body: { data: 'test' }
      }
    );

    assertStatusCode(response, 200);
    assert.strictEqual(response.body.success, true);
  });
});
```

### Example Performance Benchmark

```javascript
import { describe, it } from 'node:test';
import assert from 'node:assert';
import { measurePerformance, makeRequest } from '../setup.js';

describe('My Feature Performance', () => {
  it('should respond quickly', async () => {
    const measured = measurePerformance(() =>
      makeRequest(`${TEST_CONFIG.mcpServerUrl}/mcp/my-endpoint`)
    );

    const { result, duration } = await measured();

    assert(duration < 200, `Too slow: ${duration}ms`);
  });
});
```

## Continuous Integration

### GitHub Actions Example

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:18
        env:
          POSTGRES_DB: wiki
          POSTGRES_USER: wikijs
          POSTGRES_PASSWORD: test_password
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: |
          cd wiki-mcp-module
          npm install

      - name: Start services
        run: docker compose up -d

      - name: Wait for services
        run: |
          timeout 60 bash -c 'until curl -f http://localhost:3001/health; do sleep 2; done'

      - name: Run tests
        run: |
          cd wiki-mcp-module
          npm test

      - name: Run performance benchmarks
        run: |
          cd wiki-mcp-module
          npm run test:performance
```

## Troubleshooting

### Tests Timeout

If tests timeout waiting for services:

```bash
# Check services are running
docker compose ps

# Check service health
curl http://localhost:3001/health
curl http://localhost:3000/healthz

# View service logs
docker compose logs mcp-server
docker compose logs wiki
```

### Database Connection Errors

```bash
# Verify database is accessible
docker compose exec postgres psql -U wikijs -d wiki -c "SELECT 1"

# Check connection settings match .env
cat .env | grep POSTGRES
```

### Test Data Issues

```bash
# Recreate test pages
node scripts/create-pages-api.js

# Check pages exist
curl http://localhost:3001/mcp/resources | jq '.pagination.total'
```

### Performance Benchmarks Failing

Performance benchmarks may fail due to:
- System load (close other applications)
- Network latency (run tests locally)
- Database performance (ensure indexes are created)
- First-run cache warming (run benchmarks twice)

To adjust thresholds for your environment, edit:
```javascript
// tests/performance/benchmarks.test.js
const THRESHOLDS = {
  health: 50,        // Increase if needed
  metadata: 100,
  resourceList: 200,
  // ...
};
```

## Best Practices

1. **Run tests locally before committing**
   ```bash
   npm test
   ```

2. **Run performance benchmarks to catch regressions**
   ```bash
   npm run test:performance
   ```

3. **Use descriptive test names**
   - Good: `should return 404 for non-existent resource`
   - Bad: `test 1`

4. **Test edge cases**
   - Empty inputs
   - Invalid data types
   - Large datasets
   - Concurrent requests

5. **Keep tests isolated**
   - Don't depend on test execution order
   - Clean up test data
   - Use unique identifiers

6. **Monitor performance trends**
   - Track benchmark results over time
   - Set up alerts for regressions
   - Document performance improvements

## Test Coverage

Current test coverage includes:

- ✅ All MCP protocol endpoints
- ✅ Resource listing and pagination
- ✅ Search (full-text, semantic, hybrid)
- ✅ Batch operations
- ✅ Error handling
- ✅ LLM client workflows
- ✅ Performance benchmarks
- ✅ Concurrent request handling
- ✅ Sustained load testing

Target: > 80% code coverage for critical paths

## Future Enhancements

- [ ] Unit tests for individual modules
- [ ] End-to-end tests with real LLM clients
- [ ] Load testing with k6 or Artillery
- [ ] Security testing (authentication, authorization)
- [ ] Chaos engineering tests
- [ ] Visual regression testing for Wiki.js UI

## Support

For questions or issues with testing:

1. Check this documentation
2. Review test output for error details
3. Check service logs: `docker compose logs`
4. Consult the main README.md
5. Open an issue on GitHub

---

**Last Updated:** 2025-11-08
**Test Suite Version:** 1.0.0
