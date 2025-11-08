# Embedding Scheduler Documentation

## Overview

The AI-Wiki project includes an automated embedding scheduler that ensures your vector embeddings stay synchronized with wiki content. This document covers the scheduling system, manual vectorization tools, and best practices.

## Components

The vectorization system consists of three main components:

1. **Embedding Scheduler** - Cron-based scheduler that queues pages daily
2. **Vectorization Worker** - Background service that processes the queue continuously
3. **Manual Vectorization Script** - CLI tool for immediate vectorization needs

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Daily at 9 PM                            │
│                 Embedding Scheduler                         │
│            (embedding-scheduler service)                    │
└────────────────────────────┬────────────────────────────────┘
                             │
                             ▼
                 ┌───────────────────────┐
                 │  Vectorization Queue  │
                 │     (PostgreSQL)      │
                 └───────────┬───────────┘
                             │
                             ▼
                 ┌───────────────────────┐
                 │ Vectorization Worker  │
                 │  (continuous polling) │
                 └───────────┬───────────┘
                             │
                             ▼
                 ┌───────────────────────┐
                 │   Page Embeddings     │
                 │  (pgvector storage)   │
                 └───────────────────────┘
```

## 1. Embedding Scheduler

### Overview

The embedding scheduler runs as a separate Docker container and uses `node-cron` to queue all wiki pages for re-vectorization at a scheduled time (default: 9 PM daily).

### Configuration

Configure the scheduler via environment variables in your `.env` file:

```bash
# Enable vector search (required)
VECTOR_ENABLED=true

# Cron schedule (minute hour day month weekday)
# Examples:
#   0 21 * * *     = 9 PM every day (default)
#   0 2 * * *      = 2 AM every day
#   0 12 * * 0     = Noon every Sunday
#   */30 * * * *   = Every 30 minutes
EMBEDDING_SCHEDULE_TIME=0 21 * * *

# Timezone for scheduling (default: UTC)
TZ=America/New_York

# Database connection
POSTGRES_HOST=postgres
POSTGRES_PORT=5432
POSTGRES_DB=wiki
POSTGRES_USER=wikijs
POSTGRES_PASSWORD=changeme
```

### Docker Compose Service

The scheduler is defined in `docker/docker-compose.yml`:

```yaml
embedding-scheduler:
  build:
    context: ..
    dockerfile: docker/mcp-server/Dockerfile
  container_name: ai-wiki-embedding-scheduler
  restart: unless-stopped
  command: npm run scheduler
  env_file:
    - ../.env
  depends_on:
    postgres:
      condition: service_healthy
  environment:
    EMBEDDING_SCHEDULE_TIME: ${EMBEDDING_SCHEDULE_TIME:-0 21 * * *}
    TZ: ${TZ:-UTC}
    VECTOR_ENABLED: ${VECTOR_ENABLED:-true}
```

### Running the Scheduler

**With Docker Compose:**
```bash
# Start all services including scheduler
docker compose up -d

# View scheduler logs
docker compose logs -f embedding-scheduler

# Restart scheduler (e.g., after config change)
docker compose restart embedding-scheduler
```

**Standalone (development):**
```bash
cd wiki-mcp-module
npm install  # Install node-cron dependency
npm run scheduler
```

### Cron Schedule Format

The scheduler uses standard cron syntax:

```
┌───────────── minute (0 - 59)
│ ┌───────────── hour (0 - 23)
│ │ ┌───────────── day of month (1 - 31)
│ │ │ ┌───────────── month (1 - 12)
│ │ │ │ ┌───────────── day of week (0 - 6) (Sunday to Saturday)
│ │ │ │ │
│ │ │ │ │
* * * * *
```

**Common Examples:**

| Schedule | Cron Expression | Description |
|----------|----------------|-------------|
| Daily 9 PM | `0 21 * * *` | Every day at 9:00 PM |
| Daily 2 AM | `0 2 * * *` | Every day at 2:00 AM |
| Twice daily | `0 6,18 * * *` | At 6 AM and 6 PM |
| Weekly (Sunday) | `0 3 * * 0` | Sunday at 3:00 AM |
| Every 6 hours | `0 */6 * * *` | At 00:00, 06:00, 12:00, 18:00 |
| Every hour | `0 * * * *` | At the top of every hour |

### Monitoring

Check scheduler status:

```bash
# View logs
docker compose logs embedding-scheduler

# Check if scheduler is running
docker compose ps embedding-scheduler

# View next scheduled run
docker compose logs embedding-scheduler | grep "Next run"
```

## 2. Vectorization Worker

### Overview

The vectorization worker continuously polls the `vectorization_queue` table and processes pending items in batches. It runs independently of the scheduler.

### Configuration

```bash
# Worker poll interval in milliseconds (default: 30 seconds)
VECTORIZATION_POLL_INTERVAL=30000

# Number of pages to process per batch (default: 5)
VECTORIZATION_BATCH_SIZE=5

# Whether to retry previously failed items (default: false)
VECTORIZATION_RETRY_FAILED=false

# Embedding provider configuration
EMBEDDING_PROVIDER=ollama  # or: ollama, python
EMBEDDING_MODEL=nomic-embed-text
OPENAI_API_KEY=

# For local embeddings
OLLAMA_HOST=http://host.docker.internal:11434
OLLAMA_MODEL=nomic-embed-text
```

### Running the Worker

**With Docker Compose:**
```bash
# Start worker
docker compose up -d vectorization-worker

# View worker logs
docker compose logs -f vectorization-worker

# Stop worker
docker compose stop vectorization-worker
```

**Standalone:**
```bash
cd wiki-mcp-module
npm run worker
```

### Monitoring

```bash
# View real-time processing
docker compose logs -f vectorization-worker

# Check worker health
docker compose ps vectorization-worker

# View processing statistics
node scripts/manual-vectorization.js --stats
```

## 3. Manual Vectorization Script

### Overview

For immediate vectorization needs, use the manual script. This is useful for:
- Initial bulk vectorization
- Testing embedding configuration
- Immediate updates without waiting for schedule
- Recovery after configuration changes

### Usage

```bash
# Basic usage (queue and process all pages immediately)
node scripts/manual-vectorization.js --wait

# Queue all pages (let worker process them)
node scripts/manual-vectorization.js --queue-only

# Process existing queue
node scripts/manual-vectorization.js --process-only

# Vectorize a specific page
node scripts/manual-vectorization.js --page-id=42

# Show current statistics
node scripts/manual-vectorization.js --stats

# Custom batch size
node scripts/manual-vectorization.js --batch-size=20 --wait

# Show help
node scripts/manual-vectorization.js --help
```

### Examples

**Initial setup - vectorize all content:**
```bash
cd /path/to/ai-wiki
node scripts/manual-vectorization.js --wait
```

**Test single page:**
```bash
node scripts/manual-vectorization.js --page-id=29
```

**View statistics:**
```bash
node scripts/manual-vectorization.js --stats
```

Expected output:
```
╔════════════════════════════════════════════════════════════╗
║  Vectorization Statistics                                  ║
╟────────────────────────────────────────────────────────────╢
║  Total Pages:        10                                    ║
║  Vectorized Pages:   10                                    ║
║  Coverage:           100.0%                                ║
╟────────────────────────────────────────────────────────────╢
║  Queue Status:                                             ║
║    Pending:          0                                     ║
║    Processing:       0                                     ║
║    Completed:        10                                    ║
║    Failed:           0                                     ║
╟────────────────────────────────────────────────────────────╢
║  Embeddings by Type:                                       ║
║    title:                                                30 ║
║    metadata:                                             10 ║
║    full_page:                                            15 ║
╚════════════════════════════════════════════════════════════╝
```

## Workflow Scenarios

### Scenario 1: Fresh Installation

```bash
# 1. Start all services
docker compose up -d

# 2. Create some wiki pages via UI
# ...

# 3. Initial bulk vectorization
node scripts/manual-vectorization.js --wait

# 4. Verify
node scripts/manual-vectorization.js --stats

# 5. Scheduler will handle daily updates from now on
```

### Scenario 2: Configuration Change

If you change embedding providers or models, re-vectorize all content:

```bash
# 1. Update .env file
# EMBEDDING_PROVIDER=ollama
# OLLAMA_MODEL=nomic-embed-text

# 2. Restart services
docker compose restart mcp-server vectorization-worker

# 3. Re-vectorize all pages
node scripts/manual-vectorization.js --queue-only

# 4. Monitor worker processing
docker compose logs -f vectorization-worker
```

### Scenario 3: Immediate Update

Force immediate re-vectorization instead of waiting for scheduled time:

```bash
# Queue all pages and let worker process
node scripts/manual-vectorization.js --queue-only

# OR process immediately
node scripts/manual-vectorization.js --wait
```

### Scenario 4: Troubleshooting Failed Embeddings

```bash
# 1. Check stats to see failures
node scripts/manual-vectorization.js --stats

# 2. View worker logs for errors
docker compose logs vectorization-worker

# 3. Enable retry on worker
# Edit .env: VECTORIZATION_RETRY_FAILED=true
docker compose restart vectorization-worker

# 4. Manually retry specific page
node scripts/manual-vectorization.js --page-id=42
```

## Best Practices

### 1. Scheduling Time

Choose a time when:
- Wiki usage is low
- Embedding API costs are acceptable
- System resources are available

```bash
# Good: 2 AM when usage is low
EMBEDDING_SCHEDULE_TIME=0 2 * * *

# Good: Sunday night for weekly sync
EMBEDDING_SCHEDULE_TIME=0 22 * * 0
```

### 2. Worker Configuration

Balance between responsiveness and resource usage:

```bash
# High traffic wiki: faster polling, larger batches
VECTORIZATION_POLL_INTERVAL=10000  # 10 seconds
VECTORIZATION_BATCH_SIZE=10

# Low traffic wiki: slower polling, smaller batches
VECTORIZATION_POLL_INTERVAL=60000  # 60 seconds
VECTORIZATION_BATCH_SIZE=3
```

### 3. Timezone Awareness

Always set explicit timezone:

```bash
# Bad: relies on server timezone
# TZ not set

# Good: explicit timezone
TZ=America/New_York
EMBEDDING_SCHEDULE_TIME=0 21 * * *  # 9 PM Eastern
```

### 4. Monitoring

Set up monitoring for:
- Scheduler execution (check logs)
- Worker health (container status)
- Queue backlog (statistics)
- Failed embeddings (error logs)

```bash
# Daily health check script
#!/bin/bash
echo "=== Queue Status ==="
node scripts/manual-vectorization.js --stats

echo "=== Recent Errors ==="
docker compose logs --tail=50 vectorization-worker | grep -i error
```

### 5. Cost Management

For cloud embedding providers (OpenAI):

```bash
# Use smaller model to reduce costs
EMBEDDING_MODEL=text-embedding-3-small  # $0.02 / 1M tokens

# OR use local embeddings (free)
EMBEDDING_PROVIDER=ollama
OLLAMA_MODEL=nomic-embed-text
```

## Troubleshooting

### Scheduler not running

```bash
# Check container status
docker compose ps embedding-scheduler

# View logs
docker compose logs embedding-scheduler

# Verify cron expression
docker compose exec embedding-scheduler sh -c 'echo $EMBEDDING_SCHEDULE_TIME'

# Restart scheduler
docker compose restart embedding-scheduler
```

### Worker not processing queue

```bash
# Check worker status
docker compose ps vectorization-worker

# View worker logs
docker compose logs vectorization-worker

# Check queue manually
docker compose exec postgres psql -U wikijs -d wiki \
  -c "SELECT COUNT(*) FROM mcp.vectorization_queue WHERE status='pending';"

# Restart worker
docker compose restart vectorization-worker
```

### High queue backlog

```bash
# Increase batch size
VECTORIZATION_BATCH_SIZE=20

# Decrease poll interval
VECTORIZATION_POLL_INTERVAL=5000

# Run manual processing in parallel
node scripts/manual-vectorization.js --process-only --batch-size=50
```

### Embedding API errors

```bash
# Check API key
docker compose exec mcp-server sh -c 'echo $OPENAI_API_KEY'

# Check provider endpoint
docker compose logs vectorization-worker | grep -i "error"

# Switch to local provider temporarily
EMBEDDING_PROVIDER=ollama
docker compose restart vectorization-worker mcp-server
```

## Database Schema

The scheduler and worker use these tables:

```sql
-- Queue table
CREATE TABLE mcp.vectorization_queue (
  id SERIAL PRIMARY KEY,
  page_id INTEGER NOT NULL,
  operation VARCHAR(10) NOT NULL,  -- 'create', 'update', 'delete'
  status VARCHAR(20) DEFAULT 'pending',  -- 'pending', 'processing', 'completed', 'failed'
  retry_count INTEGER DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Embeddings table
CREATE TABLE mcp.page_embeddings (
  id SERIAL PRIMARY KEY,
  page_id INTEGER REFERENCES pages(id) ON DELETE CASCADE,
  chunk_index INTEGER,
  content_type VARCHAR(50),  -- 'full_page', 'title', 'metadata'
  content_text TEXT,
  embedding VECTOR(1536),
  metadata JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

## API Endpoints

The MCP server provides endpoints for queue management:

```bash
# Queue all pages
curl -X POST http://localhost:3001/mcp/vectorization/queue-all

# Queue specific page
curl -X POST http://localhost:3001/mcp/vectorization/queue/42

# Process queue batch
curl -X POST http://localhost:3001/mcp/vectorization/process

# Get statistics
curl http://localhost:3001/mcp/vectorization/stats

# View queue
curl http://localhost:3001/mcp/vectorization/queue
```

## Performance Considerations

### Memory Usage

Each embedding consumes memory:
- OpenAI text-embedding-3-small: ~6 KB per embedding (1536 dimensions)
- Batch processing helps manage memory

### Processing Time

Estimated times (will vary):
- Single page: 1-3 seconds (depends on content size)
- 100 pages: 2-5 minutes (with batch size 5)
- 1000 pages: 20-50 minutes

### Network Usage

- OpenAI API: ~1-2 KB per request
- Ollama (local): no external network usage

## Security Considerations

1. **API Keys**: Store in `.env`, never commit
2. **Database Access**: Use strong passwords, limit network access
3. **Container Security**: Run with minimal privileges
4. **Rate Limiting**: Monitor API usage to avoid rate limits

## Related Documentation

- [Local Embeddings Guide](./LOCAL-EMBEDDINGS.md)
- [Vector Search Implementation](./PHASE3-COMPLETION.md)
- [Testing Guide](./TESTING.md)

---

*Last Updated: 2025-11-08*
