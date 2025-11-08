# Local Embedding Guide

This guide explains how to run vector search completely airgapped using local embedding models instead of OpenAI's API.

## Why Local Embeddings?

- **Privacy**: Data never leaves your infrastructure
- **Cost**: No API fees
- **Reliability**: No dependency on external services
- **Compliance**: Meet data residency requirements
- **Offline**: Works in airgapped environments

## Option 1: Ollama (Recommended - Easiest)

**Ollama** is the simplest way to run local embeddings.

### Install Ollama

```bash
# macOS/Linux
curl -fsSL https://ollama.com/install.sh | sh

# Or download from https://ollama.com
```

### Pull an Embedding Model

```bash
# Recommended: Nomic Embed (768 dimensions)
ollama pull nomic-embed-text

# Alternative: Larger model (1024 dimensions)
ollama pull mxbai-embed-large

# Alternative: Smaller/faster (384 dimensions)
ollama pull all-minilm
```

### Configure AI-Wiki

Edit `.env`:

```bash
# Enable vector search
VECTOR_ENABLED=true

# Use Ollama for embeddings
EMBEDDING_PROVIDER=ollama
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=nomic-embed-text

# Set vector dimension to match model
VECTOR_DIMENSION=768
```

### Update Database Schema

If you're switching from OpenAI (1536 dims) to a different dimension:

```sql
-- Connect to PostgreSQL
docker compose exec postgres psql -U wikijs -d wiki

-- Alter embedding column
ALTER TABLE mcp.page_embeddings
ALTER COLUMN embedding TYPE vector(768);

-- Rebuild HNSW index
DROP INDEX IF EXISTS mcp.idx_page_embeddings_vector_hnsw;
CREATE INDEX idx_page_embeddings_vector_hnsw
    ON mcp.page_embeddings
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);
```

### Restart and Test

```bash
cd docker
docker compose restart mcp-server

# Test
curl -X POST http://localhost:3001/mcp/search/semantic \
  -H 'Content-Type: application/json' \
  -d '{"query":"test"}' | jq
```

## Option 2: Python Embedding Service (Most Flexible)

For maximum control and choice of models.

### Add to Docker Compose

Edit `docker/docker-compose.yml`:

```yaml
services:
  # ... existing services ...

  embedding-service:
    build:
      context: ../embedding-service
      dockerfile: Dockerfile
    container_name: ai-wiki-embeddings
    restart: unless-stopped
    environment:
      DEFAULT_MODEL: all-MiniLM-L6-v2
    ports:
      - "8000:8000"
    networks:
      - ai-wiki-network
    healthcheck:
      test: ["CMD", "python", "-c", "import requests; requests.get('http://localhost:8000/health')"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 60s
```

### Start the Service

```bash
cd docker
docker compose up -d embedding-service

# Wait for model to load (first time is slow)
docker compose logs -f embedding-service
```

### Configure AI-Wiki

Edit `.env`:

```bash
# Enable vector search
VECTOR_ENABLED=true

# Use Python embedding service
EMBEDDING_PROVIDER=python
PYTHON_EMBEDDING_HOST=http://embedding-service:8000
PYTHON_EMBEDDING_MODEL=all-MiniLM-L6-v2

# Set dimension based on model
VECTOR_DIMENSION=384
```

### Update Database Schema (if needed)

```sql
-- If switching from different dimensions
ALTER TABLE mcp.page_embeddings
ALTER COLUMN embedding TYPE vector(384);

-- Rebuild index
DROP INDEX IF EXISTS mcp.idx_page_embeddings_vector_hnsw;
CREATE INDEX idx_page_embeddings_vector_hnsw
    ON mcp.page_embeddings
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);
```

### Restart and Test

```bash
docker compose restart mcp-server

# Test embedding service directly
curl http://localhost:8000/health

# Test semantic search
curl -X POST http://localhost:3001/mcp/search/semantic \
  -H 'Content-Type: application/json' \
  -d '{"query":"test"}' | jq
```

## Model Comparison

### Ollama Models

| Model | Dimensions | Size | Speed | Quality | Use Case |
|-------|-----------|------|-------|---------|----------|
| `nomic-embed-text` | 768 | 137MB | Fast | Good | **Recommended default** |
| `mxbai-embed-large` | 1024 | 335MB | Medium | Better | Higher quality |
| `all-minilm` | 384 | 23MB | Very Fast | OK | Resource constrained |

### Python/Sentence Transformers Models

| Model | Dimensions | Size | Speed | Quality | Use Case |
|-------|-----------|------|-------|---------|----------|
| `all-MiniLM-L6-v2` | 384 | 90MB | Fast | Good | **Recommended for speed** |
| `all-mpnet-base-v2` | 768 | 420MB | Medium | Better | Balanced |
| `bge-small-en-v1.5` | 384 | 130MB | Fast | Good | Good performance |
| `bge-base-en-v1.5` | 768 | 440MB | Medium | Better | **Recommended for quality** |
| `bge-large-en-v1.5` | 1024 | 1.3GB | Slower | Best | Best quality |

### Performance Comparison

**Speed** (embeddings/second on CPU):
- all-MiniLM-L6-v2: ~1000/s
- nomic-embed-text: ~500/s
- bge-base-en-v1.5: ~300/s
- bge-large-en-v1.5: ~100/s

**Quality** (MTEB benchmark):
- bge-large-en-v1.5: 64.23
- bge-base-en-v1.5: 63.25
- nomic-embed-text: 62.39
- all-mpnet-base-v2: 57.78
- all-MiniLM-L6-v2: 56.26

## Complete Configuration Examples

### Example 1: Ollama with nomic-embed-text

`.env`:
```bash
VECTOR_ENABLED=true
EMBEDDING_PROVIDER=ollama
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=nomic-embed-text
VECTOR_DIMENSION=768
```

### Example 2: Python with BGE-base

`.env`:
```bash
VECTOR_ENABLED=true
EMBEDDING_PROVIDER=python
PYTHON_EMBEDDING_HOST=http://embedding-service:8000
PYTHON_EMBEDDING_MODEL=bge-base-en-v1.5
VECTOR_DIMENSION=768
```

### Example 3: Python with fast small model

`.env`:
```bash
VECTOR_ENABLED=true
EMBEDDING_PROVIDER=python
PYTHON_EMBEDDING_HOST=http://embedding-service:8000
PYTHON_EMBEDDING_MODEL=all-MiniLM-L6-v2
VECTOR_DIMENSION=384
```

## Switching Between Providers

### From OpenAI to Local

1. **Stop vectorization**:
   ```bash
   # Don't process queue until migration is complete
   ```

2. **Clear existing embeddings**:
   ```sql
   docker compose exec postgres psql -U wikijs -d wiki -c \
     "TRUNCATE TABLE mcp.page_embeddings;"
   ```

3. **Update database schema** (if dimensions changed):
   ```sql
   # See examples above
   ```

4. **Update `.env`** with new provider settings

5. **Restart MCP server**:
   ```bash
   docker compose restart mcp-server
   ```

6. **Re-vectorize all pages**:
   ```bash
   curl -X POST http://localhost:3001/mcp/vectorization/queue-all
   curl -X POST http://localhost:3001/mcp/vectorization/process \
     -H 'Content-Type: application/json' \
     -d '{"limit":100}'
   ```

### Between Local Providers

Same steps as above if dimensions change. If dimensions are the same (e.g., both 768), you can skip the database schema update.

## Troubleshooting

### Ollama: Connection Refused

```bash
# Check if Ollama is running
curl http://localhost:11434/api/version

# If not, start Ollama
ollama serve

# Or install systemd service (Linux)
sudo systemctl enable ollama
sudo systemctl start ollama
```

### Python Service: Model Loading Slow

First model load downloads from HuggingFace. This can take time:
- all-MiniLM-L6-v2: ~90MB (30 seconds)
- bge-base-en-v1.5: ~440MB (2-3 minutes)
- bge-large-en-v1.5: ~1.3GB (5-10 minutes)

Models are cached in the container. Subsequent starts are fast.

### Python Service: Out of Memory

Reduce model size or increase Docker memory:

```bash
# Use smaller model
PYTHON_EMBEDDING_MODEL=all-MiniLM-L6-v2

# Or increase Docker memory
docker compose down
# Increase Docker Desktop memory in settings
docker compose up -d
```

### Dimension Mismatch Error

```
ERROR: cannot cast type vector(1536) to vector(768)
```

You need to update the database schema (see examples above).

## Performance Optimization

### CPU Optimization

Python service can use multiple CPU cores:

Edit `embedding-service/app.py`:
```python
# Add workers parameter
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, workers=4)
```

### GPU Acceleration

For much faster inference, use GPU:

1. Install NVIDIA Container Toolkit
2. Update docker-compose.yml:
   ```yaml
   embedding-service:
     deploy:
       resources:
         reservations:
           devices:
             - driver: nvidia
               count: 1
               capabilities: [gpu]
   ```

3. Use GPU-enabled base image in Dockerfile:
   ```dockerfile
   FROM nvidia/cuda:11.8.0-runtime-ubuntu22.04
   ```

Performance improvement: 10-50x faster!

### Model Caching

Python service caches models in memory. For multiple models:

```python
# Preload models on startup
@app.on_event("startup")
async def startup_event():
    models_to_load = ["all-MiniLM-L6-v2", "bge-base-en-v1.5"]
    for model_name in models_to_load:
        get_model(model_name)
```

## Cost Comparison

### OpenAI
- $0.02 per 1M tokens
- 10,000 pages: ~$0.20
- 100,000 pages: ~$2.00
- **Ongoing cost for queries**

### Local (one-time setup cost)
- Hardware: $0 (use existing servers)
- Electricity: Minimal (~10W idle, ~100W active)
- **10,000 pages: $0.00 ongoing**
- **100,000 pages: $0.00 ongoing**

**ROI**: Break-even at ~10,000 pages, then pure savings.

## Recommendations

### For Development/Testing
- **Ollama** with `nomic-embed-text`
- Fast to set up, good quality
- No Docker complexity

### For Production (Small Scale)
- **Python service** with `bge-base-en-v1.5`
- Best quality-to-speed ratio
- Easily containerized

### For Production (Large Scale)
- **Python service** with GPU and `bge-large-en-v1.5`
- Best quality
- Fast with GPU acceleration

### For Resource-Constrained
- **Ollama** with `all-minilm`
- or **Python** with `all-MiniLM-L6-v2`
- Minimal resources, acceptable quality

## Next Steps

After configuring local embeddings:

1. **Test the configuration**:
   ```bash
   ./scripts/test-vector-search.sh
   ```

2. **Queue existing pages**:
   ```bash
   curl -X POST http://localhost:3001/mcp/vectorization/queue-all
   ```

3. **Process the queue**:
   ```bash
   # Manual
   curl -X POST http://localhost:3001/mcp/vectorization/process \
     -H 'Content-Type: application/json' \
     -d '{"limit":100}'

   # Or start background worker
   docker compose exec mcp-server npm run worker
   ```

4. **Monitor progress**:
   ```bash
   curl http://localhost:3001/mcp/vectorization/stats | jq
   ```

---

**You now have a fully airgapped, privacy-preserving vector search system!**
