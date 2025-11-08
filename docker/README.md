# Docker Setup for AI-Wiki

This directory contains Docker configurations for running the AI-Wiki stack locally.

## Quick Start

```bash
# From the project root directory
cd docker

# Start the stack
docker compose up -d

# Watch logs
docker compose logs -f

# Stop the stack
docker compose down

# Stop and remove volumes (WARNING: deletes all data)
docker compose down -v
```

## Services

### 1. PostgreSQL 17 + pgvector
- **Container**: `ai-wiki-postgres`
- **Port**: 5432 (configurable via `POSTGRES_PORT`)
- **Image**: Custom build from `./postgres/Dockerfile`
- **Features**:
  - PostgreSQL 17
  - pgvector extension for vector similarity search
  - Pre-configured schema for embeddings
  - Automatic initialization scripts

### 2. Wiki.js
- **Container**: `ai-wiki-app`
- **Port**: 3000 (configurable via `WIKI_PORT`)
- **Image**: Official Wiki.js image (will be customized in Phase 2)
- **Features**:
  - Full Wiki.js functionality
  - PostgreSQL backend
  - Ready for MCP module integration

### 3. pgAdmin (Optional - Development Only)
- **Container**: `ai-wiki-pgadmin`
- **Port**: 5050 (configurable via `PGADMIN_PORT`)
- **Profile**: `dev` (only starts with `--profile dev`)
- **Usage**: `docker compose --profile dev up -d`

## Initial Setup

### 1. Configure Environment

```bash
# Copy example environment file
cp ../.env.example ../.env

# Edit with your values
nano ../.env
```

### 2. Build and Start

```bash
# Build images
docker compose build

# Start services
docker compose up -d

# Check status
docker compose ps

# Watch logs
docker compose logs -f wiki
```

### 3. Access Wiki.js

1. Open browser to http://localhost:3000
2. Follow Wiki.js setup wizard:
   - Set administrator email and password
   - Configure wiki name and description
   - Database is already configured automatically

### 4. Verify PostgreSQL + pgvector

```bash
# Connect to PostgreSQL
docker compose exec postgres psql -U wikijs -d wiki

# Check pgvector extension
SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';

# Check MCP schema
\dn mcp

# View embedding tables
\dt mcp.*

# Exit
\q
```

## Development Workflow

### With pgAdmin

```bash
# Start with pgAdmin
docker compose --profile dev up -d

# Access pgAdmin at http://localhost:5050
# Login: admin@localhost / admin (from .env)

# Add server connection:
# - Host: postgres
# - Port: 5432
# - Database: wiki
# - Username: wikijs
# - Password: (from .env)
```

### Logs and Debugging

```bash
# View all logs
docker compose logs

# Follow logs for specific service
docker compose logs -f postgres
docker compose logs -f wiki

# View last 100 lines
docker compose logs --tail=100 wiki
```

### Database Management

```bash
# Backup database
docker compose exec postgres pg_dump -U wikijs wiki > backup.sql

# Restore database
cat backup.sql | docker compose exec -T postgres psql -U wikijs wiki

# Access PostgreSQL shell
docker compose exec postgres psql -U wikijs -d wiki
```

### Rebuild After Changes

```bash
# Rebuild specific service
docker compose build postgres
docker compose build wiki

# Restart service
docker compose restart postgres
docker compose restart wiki

# Rebuild and restart
docker compose up -d --build
```

## Data Persistence

Data is persisted in Docker volumes:

```bash
# List volumes
docker volume ls | grep ai-wiki

# Inspect volume
docker volume inspect ai-wiki_postgres-data
docker volume inspect ai-wiki_wiki-data

# Backup volume
docker run --rm -v ai-wiki_postgres-data:/data -v $(pwd):/backup \
  alpine tar czf /backup/postgres-backup.tar.gz /data
```

## Troubleshooting

### Wiki.js won't start

```bash
# Check database is ready
docker compose ps postgres

# Check database connection
docker compose exec postgres pg_isready -U wikijs -d wiki

# View Wiki.js logs
docker compose logs wiki
```

### Database connection errors

```bash
# Verify environment variables
docker compose config

# Check network
docker network inspect ai-wiki-network

# Restart in correct order
docker compose down
docker compose up -d postgres
# Wait for postgres to be healthy
docker compose up -d wiki
```

### Reset everything

```bash
# Stop and remove all containers, volumes, and networks
docker compose down -v

# Remove images
docker rmi ai-wiki-postgres ai-wiki-wiki

# Start fresh
docker compose up -d --build
```

### pgvector not working

```bash
# Verify extension is installed
docker compose exec postgres psql -U wikijs -d wiki -c "SELECT * FROM pg_extension WHERE extname='vector';"

# Check initialization logs
docker compose logs postgres | grep pgvector

# Recreate database (WARNING: deletes data)
docker compose down -v
docker compose up -d --build
```

## Production Considerations

**Important**: This Docker Compose setup is for **local development only**.

For production deployment:
- Use Kubernetes with Helm charts (see `/helm` directory)
- Use managed PostgreSQL (AWS RDS, Azure Database, Google Cloud SQL)
- Configure proper secrets management
- Set up SSL/TLS certificates
- Configure backups and disaster recovery
- Use production-grade logging and monitoring
- Review security settings

See [../docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md) for production deployment guide.

## Network Architecture

```
┌─────────────────────────────────┐
│  Host Machine                   │
│                                 │
│  http://localhost:3000 ────────┼───> Wiki.js (port 3000)
│  http://localhost:5432 ────────┼───> PostgreSQL (port 5432)
│  http://localhost:5050 ────────┼───> pgAdmin (port 5050, dev profile)
│                                 │
└─────────────────────────────────┘
                 │
                 │ ai-wiki-network (bridge)
                 │
┌────────────────┴────────────────┐
│                                 │
│  ┌──────────┐    ┌──────────┐  │
│  │ postgres │────│   wiki   │  │
│  │  :5432   │    │  :3000   │  │
│  └──────────┘    └──────────┘  │
│                                 │
│  ┌──────────┐                   │
│  │ pgadmin  │                   │
│  │  :80     │                   │
│  └──────────┘                   │
│                                 │
└─────────────────────────────────┘
```

## Next Steps

1. ✅ Start the stack
2. ✅ Complete Wiki.js setup wizard
3. ✅ Create test wiki pages
4. 🔲 Implement MCP server module (Phase 2)
5. 🔲 Enable vectorization (Phase 3)
6. 🔲 Test MCP endpoints with AI clients

## Files in This Directory

```
docker/
├── README.md                    # This file
├── docker-compose.yml           # Main compose configuration
├── postgres/
│   ├── Dockerfile              # PostgreSQL 17 + pgvector
│   └── init-scripts/
│       ├── 01-init-pgvector.sql       # Enable extension
│       └── 02-create-embedding-tables.sql  # Create schema
└── wiki-js/
    └── Dockerfile              # Custom Wiki.js image (Phase 2)
```
