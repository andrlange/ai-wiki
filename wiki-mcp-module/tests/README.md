# AI-Wiki Test Suite

Comprehensive testing suite for the AI-Wiki MCP server, including integration tests, LLM client simulation, and performance benchmarks.

## Quick Start

```bash
# Run all tests
npm test

# Run integration tests
npm run test:integration

# Run performance benchmarks
npm run test:performance
```

## Test Files

- `setup.js` - Common test utilities and helpers
- `integration/mcp-endpoints.test.js` - MCP endpoint tests
- `integration/llm-client.test.js` - LLM client workflow simulation
- `performance/benchmarks.test.js` - Performance measurements

## Documentation

See [docs/TESTING.md](../../docs/TESTING.md) for complete testing guide.

## Requirements

- Node.js 18+
- Docker environment running
- Wiki pages created (run `node scripts/create-pages-api.js`)

## Test Coverage

- ✅ MCP protocol endpoints
- ✅ Resource management
- ✅ Search functionality
- ✅ LLM client workflows
- ✅ Performance benchmarks
- ✅ Error handling
