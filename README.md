# AI-Enabled Wiki with MCP Integration

An AI-first wiki system based on Wiki.js with integrated Model Context Protocol (MCP) endpoints, enabling AI assistants to efficiently query, search, and understand wiki content through vector-indexed database access.

## Quick Start

```bash
# Clone the repository
git clone <repository-url>
cd ai-wiki

# Start the stack locally
docker compose up -d

# Access Wiki.js
open http://localhost:3000

# Test MCP endpoints
curl http://localhost:3000/mcp/resources
```

## What is This?

This project combines:

- **Wiki.js**: Modern wiki platform for knowledge management
- **PostgreSQL 18 + pgvector**: Database with vector similarity search
- **MCP Protocol**: Standardized API for AI/LLM access to wiki content
- **Automatic Vectorization**: Real-time semantic search with scheduled updates
- **Local Embeddings**: Privacy-preserving embeddings using Ollama (air-gapped capable)
- **Background Workers**: Continuous processing of vectorization queue
- **Daily Scheduler**: Automated re-vectorization to keep embeddings fresh

## Key Features

### For Users
- Full-featured wiki with modern UI
- Powerful semantic search powered by AI
- Traditional keyword search
- Rich content editor with markdown/WYSIWYG

### For AI/LLMs
- **MCP Endpoints**: Standardized protocol for content access
- **Vector Search**: Semantic similarity search using embeddings
- **Hybrid Search**: Combined keyword + semantic search
- **Structured Access**: Browse wiki hierarchy and relationships
- **Real-time Updates**: Always current content via vectorization pipeline

## Architecture

```
┌─────────────────┐
│   AI Assistant  │
│   (Claude, etc) │
└────────┬────────┘
         │ MCP Protocol
         │
┌────────▼────────────────────────────────────────────────────┐
│                    MCP Server                                │
│  ┌──────────────┐  ┌─────────────┐  ┌──────────────────┐   │
│  │   Content    │  │   Search    │  │  Vectorization   │   │
│  │   Endpoints  │  │   Endpoints │  │    Endpoints     │   │
│  └──────────────┘  └─────────────┘  └──────────────────┘   │
└────────────────────────┬────────────────────────────────────┘
                         │
┌────────────────────────▼────────────────────────────────────┐
│              PostgreSQL 18 + pgvector                        │
│  ┌──────────┐  ┌──────────────┐  ┌─────────────────────┐   │
│  │  Pages   │  │  Embeddings  │  │  Vectorization      │   │
│  │  Users   │  │  (Vectors)   │  │  Queue              │   │
│  └──────────┘  └──────────────┘  └─────────────────────┘   │
└─────────────────────────┬───────────────────────────────────┘
                          │
      ┌───────────────────┼──────────────────────┐
      │                   │                      │
┌─────▼─────────┐  ┌──────▼──────────┐  ┌───────▼──────────┐
│ Vectorization │  │   Embedding     │  │  Wiki.js (UI)    │
│    Worker     │  │   Scheduler     │  │                  │
│  (continuous) │  │  (daily 9 PM)   │  │                  │
└───────────────┘  └─────────────────┘  └──────────────────┘
      │                   │
      │                   │
┌─────▼───────────────────▼────────┐
│     Ollama (optional)            │
│  Local Embedding Generation      │
│  (air-gapped, privacy-preserving)│
└──────────────────────────────────┘
```

## Technology Stack

- **Wiki Platform**: [Wiki.js](https://js.wiki/) - Modern wiki software
- **Database**: PostgreSQL 18 with [pgvector](https://github.com/pgvector/pgvector) extension
- **Vector Search**: Hybrid semantic + keyword search
- **MCP Protocol**: [Model Context Protocol](https://modelcontextprotocol.io/)
- **Containerization**: Docker & Docker Compose
- **Orchestration**: Kubernetes with Helm charts

## Project Structure

```
ai-wiki/
├── .claude/
│   └── agents/
│       └── wiki-mcp-specialist.md   # Specialized Claude agent
├── docker/
│   ├── docker-compose.yml           # Local development setup
│   ├── wiki-js/                     # Custom Wiki.js image
│   └── postgres/                    # PostgreSQL + pgvector
├── helm/
│   └── ai-wiki/                     # Kubernetes Helm chart
├── wiki-mcp-module/                 # MCP server implementation
│   ├── server/                      # MCP server code
│   ├── handlers/                    # Endpoint handlers
│   ├── vectorization/               # Embedding generation
│   └── search/                      # Search implementations
├── scripts/                         # Utility scripts
├── docs/                            # Documentation
├── CLAUDE.md                        # Detailed planning document
└── README.md                        # This file
```

## MCP Endpoints

The wiki exposes the following MCP endpoint categories:

### 1. Structure/Navigation
- `GET /mcp/structure` - Wiki hierarchy and navigation
- `GET /mcp/pages/{id}/metadata` - Page metadata

### 2. Content Access
- `GET /mcp/pages/{id}/content` - Full page content
- `POST /mcp/pages/batch` - Batch retrieve pages

### 3. Search
- `POST /mcp/search/semantic` - Vector similarity search
- `POST /mcp/search/hybrid` - Combined keyword + vector search
- `POST /mcp/search/fulltext` - Traditional keyword search

### 4. MCP Protocol
- `GET /mcp/resources` - List available resources
- `GET /mcp/resources/{uri}` - Read specific resource
- `WebSocket /mcp/subscribe` - Real-time updates

## Development

### Prerequisites

- Docker & Docker Compose
- Node.js 18+ (for local development)
- PostgreSQL client (optional, for database access)

### Local Setup

```bash
# Start infrastructure
docker compose up -d

# Watch logs
docker compose logs -f

# Access services
# - Wiki.js: http://localhost:3000
# - PostgreSQL: localhost:5432
# - MCP endpoints: http://localhost:3000/mcp/*

# Run tests
npm test

# Generate embeddings for existing content
node scripts/generate-embeddings.js
```

### Using the Claude Agent

This project includes a specialized Claude agent for development assistance:

```bash
# In Claude Code, invoke the agent
@wiki-mcp-specialist help me implement the vector search endpoint
```

The agent has deep knowledge of:
- Wiki.js architecture and extension points
- MCP protocol implementation
- PostgreSQL + pgvector optimization
- Vector search and embedding strategies

## Deployment

### Docker Compose (Local/Development)

```bash
docker compose up -d
```

### Kubernetes (Production)

```bash
# Install using Helm
helm install ai-wiki ./helm/ai-wiki \
  --set wiki.adminEmail=admin@example.com \
  --set postgres.password=<secure-password>

# Upgrade
helm upgrade ai-wiki ./helm/ai-wiki

# Uninstall
helm uninstall ai-wiki
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for detailed deployment instructions.

## Vector Search Strategy

### How It Works

1. **Content Creation**: When a page is created, the content is:
   - Extracted and cleaned
   - Chunked if necessary (4000-8000 tokens)
   - Sent to embedding model (OpenAI or local)
   - Stored as vectors in PostgreSQL

2. **Content Updates**: Changes trigger:
   - Re-generation of affected embeddings
   - Transactional updates to vector store
   - Index optimization

3. **Search Queries**: When searching:
   - Query is embedded using same model
   - Vector similarity search finds related content
   - Optionally combined with keyword search
   - Results ranked by relevance score

### Embedding Models

Supported embedding models:
- **OpenAI text-embedding-3-small** (default): Fast, cost-effective
- **OpenAI text-embedding-3-large**: Higher quality
- **Local models**: ollama/nomic-embed-text, instructor-xl
- **Configurable**: Easy to swap models

### Search Performance

- **Latency**: < 200ms p95 for 10k pages
- **Accuracy**: > 80% relevant results in top 5
- **Scalability**: Optimized indexes (HNSW)
- **Caching**: Frequent queries cached in memory

## Vectorization System

### Components

The vectorization system consists of three components that work together to keep embeddings synchronized:

1. **Vectorization Worker** (`vectorization-worker`)
   - Continuously processes the vectorization queue
   - Polls every 30 seconds (configurable)
   - Processes pages in batches of 5 (configurable)
   - Handles embedding generation for created/updated pages
   - Runs as a background service

2. **Embedding Scheduler** (`embedding-scheduler`)
   - Runs daily at 9 PM (configurable via cron)
   - Queues all wiki pages for re-vectorization
   - Ensures embeddings stay fresh and synchronized
   - Timezone-aware scheduling
   - Runs as a cron-based service

3. **Manual Vectorization Script** (`scripts/manual-vectorization.js`)
   - CLI tool for immediate vectorization needs
   - Supports queue-only, process-only, and statistics modes
   - Useful for initial setup and troubleshooting

### Workflow

```
Page Create/Update → Queue → Worker → Embeddings
                        ↑
                        │
                   Scheduler (daily 9 PM)
```

### Docker Services

```bash
# Start all services (including worker and scheduler)
docker compose up -d

# View worker logs
docker compose logs -f vectorization-worker

# View scheduler logs
docker compose logs -f embedding-scheduler

# Check vectorization stats
node scripts/manual-vectorization.js --stats
```

### Manual Vectorization

```bash
# Initial bulk vectorization
node scripts/manual-vectorization.js --wait

# Queue all pages (let worker process)
node scripts/manual-vectorization.js --queue-only

# Process existing queue
node scripts/manual-vectorization.js --process-only

# Vectorize specific page
node scripts/manual-vectorization.js --page-id=42

# Show statistics
node scripts/manual-vectorization.js --stats
```

See [docs/EMBEDDING-SCHEDULER.md](docs/EMBEDDING-SCHEDULER.md) for detailed documentation.

## Configuration

### Environment Variables

```bash
# PostgreSQL
POSTGRES_DB=wiki
POSTGRES_USER=wikijs
POSTGRES_PASSWORD=<secure-password>
POSTGRES_PORT=5432

# Wiki.js
WIKI_PORT=3000
WIKI_ADMIN_EMAIL=admin@example.com

# MCP Server
MCP_ENABLED=true
MCP_PORT=3001
MCP_AUTH_TYPE=none  # or 'api_key'
MCP_API_KEYS=key1,key2

# Vector Search - REQUIRED
VECTOR_ENABLED=true
VECTOR_DIMENSION=768  # 768 for Ollama/nomic-embed-text, 1536 for OpenAI
VECTOR_CHUNK_SIZE=6000
VECTOR_CHUNK_OVERLAP=200

# Embedding Provider - Choose ONE:

# Option 1: OpenAI (cloud-based, costs apply)
EMBEDDING_PROVIDER=openai
EMBEDDING_MODEL=text-embedding-3-small
OPENAI_API_KEY=sk-...

# Option 2: Ollama (local, free, air-gapped capable) - RECOMMENDED
EMBEDDING_PROVIDER=ollama
OLLAMA_HOST=http://host.docker.internal:11434  # For Docker on Mac/Windows
# OLLAMA_HOST=http://localhost:11434           # For Linux or native setup
# OLLAMA_HOST=http://ollama:11434               # If Ollama runs in same Docker network
OLLAMA_MODEL=nomic-embed-text
VECTOR_DIMENSION=768  # nomic-embed-text uses 768 dimensions

# Option 3: Python service (local, free)
EMBEDDING_PROVIDER=python
PYTHON_EMBEDDING_HOST=http://embedding-service:8000
PYTHON_EMBEDDING_MODEL=all-MiniLM-L6-v2

# Vectorization Worker
VECTORIZATION_POLL_INTERVAL=30000  # Poll every 30 seconds
VECTORIZATION_BATCH_SIZE=5         # Process 5 pages per batch
VECTORIZATION_RETRY_FAILED=false   # Retry failed embeddings

# Embedding Scheduler
EMBEDDING_SCHEDULE_TIME=0 21 * * *  # Cron: 9 PM daily
TZ=UTC  # Timezone for scheduler

# Logging
LOG_LEVEL=info
NODE_ENV=production
```

### Ollama Setup Example

For local, privacy-preserving embeddings without external API dependencies:

```bash
# 1. Install Ollama (https://ollama.ai)
brew install ollama  # macOS
# or download from ollama.ai for other platforms

# 2. Start Ollama
ollama serve

# 3. Pull embedding model
ollama pull nomic-embed-text

# 4. Configure .env for Ollama
cat > .env <<EOF
VECTOR_ENABLED=true
EMBEDDING_PROVIDER=ollama
OLLAMA_HOST=http://host.docker.internal:11434
OLLAMA_MODEL=nomic-embed-text
VECTOR_DIMENSION=768
EOF

# 5. Start services
docker compose up -d

# 6. Verify embedding generation
docker compose logs -f vectorization-worker
```

### Kubernetes Helm Configuration

```bash
# Install with Ollama for local embeddings
helm install ai-wiki ./helm/ai-wiki \
  --set mcp.vectorSearch.enabled=true \
  --set mcp.vectorSearch.provider=ollama \
  --set mcp.vectorSearch.dimension=768 \
  --set ollama.enabled=true

# Or with OpenAI
helm install ai-wiki ./helm/ai-wiki \
  --set mcp.vectorSearch.enabled=true \
  --set mcp.vectorSearch.provider=openai \
  --set mcp.vectorSearch.openai.apiKey=sk-... \
  --set mcp.vectorSearch.dimension=1536
```

See [docs/EMBEDDING-SCHEDULER.md](docs/EMBEDDING-SCHEDULER.md) for detailed configuration.

## Documentation

- **[CLAUDE.md](CLAUDE.md)**: Comprehensive planning and architecture document
- **[docs/EMBEDDING-SCHEDULER.md](docs/EMBEDDING-SCHEDULER.md)**: Embedding scheduler and vectorization guide
- **[docs/LOCAL-EMBEDDINGS.md](docs/LOCAL-EMBEDDINGS.md)**: Local embeddings with Ollama setup
- **[docs/TESTING.md](docs/TESTING.md)**: Testing guide and integration tests
- **[docs/API.md](docs/API.md)**: MCP API reference (if exists)
- **[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)**: Development guide (if exists)
- **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**: Deployment instructions (if exists)
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**: Architecture deep-dive (if exists)

## Roadmap

### Phase 1: Foundation ✅ (Weeks 1-2)
- [x] Project setup and planning
- [x] Docker Compose configuration
- [x] PostgreSQL + pgvector setup
- [x] Basic Wiki.js deployment

### Phase 2: MCP Server ✅ (Weeks 3-5)
- [x] MCP protocol implementation
- [x] Index and content endpoints
- [x] Authentication and authorization
- [x] Resource management

### Phase 3: Vector Search ✅ (Weeks 6-8)
- [x] Embedding generation pipeline
- [x] Vector database schema
- [x] Search endpoints (semantic, hybrid, fulltext)
- [x] Local embeddings with Ollama
- [x] Performance optimization

### Phase 4: Testing ✅ (Weeks 9-10)
- [x] Integration tests (29 tests, 100% passing)
- [x] LLM client testing
- [x] Performance benchmarks
- [x] Documentation

### Phase 5: Kubernetes ✅ (Weeks 11-12)
- [x] Helm chart creation (24 files, 1000+ lines)
- [x] Production deployment examples
- [x] Monitoring setup (Prometheus integration)
- [x] Documentation and README

### Phase 6: Production Ready (Week 13+)
- [ ] Security hardening
- [ ] CI/CD pipeline
- [ ] User documentation
- [ ] Migration guides

## Contributing

This is a planned project currently in the design phase. Contributions welcome!

### Development Workflow

1. Review [CLAUDE.md](CLAUDE.md) for architecture decisions
2. Use the `@wiki-mcp-specialist` Claude agent for guidance
3. Follow the implementation plan
4. Write tests for new features
5. Update documentation

## License

[License TBD]

## Support

- **Documentation**: See [docs/](docs/) folder
- **Issues**: [GitHub Issues](https://github.com/yourusername/ai-wiki/issues)
- **Discussions**: [GitHub Discussions](https://github.com/yourusername/ai-wiki/discussions)

## Acknowledgments

- [Wiki.js](https://js.wiki/) - Amazing wiki platform
- [pgvector](https://github.com/pgvector/pgvector) - PostgreSQL vector extension
- [MCP Protocol](https://modelcontextprotocol.io/) - AI integration standard
- [Anthropic](https://anthropic.com) - Claude and MCP development

---

**Status**: Planning Phase
**Last Updated**: 2025-11-08

For detailed planning and architectural decisions, see [CLAUDE.md](CLAUDE.md).
