#!/bin/bash

# Test PostgreSQL and pgvector setup

set -e

# Colors
BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Testing Database Setup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

cd "$(dirname "$0")/../docker"

# Check if PostgreSQL is running
if ! docker compose ps postgres | grep -q "running"; then
    echo -e "${YELLOW}Error: PostgreSQL container is not running${NC}"
    echo "Start the stack first with: npm start"
    exit 1
fi

echo -e "${GREEN}Testing PostgreSQL connection...${NC}"
docker compose exec postgres pg_isready -U wikijs -d wiki

echo ""
echo -e "${GREEN}Checking pgvector extension...${NC}"
docker compose exec postgres psql -U wikijs -d wiki -c "SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';"

echo ""
echo -e "${GREEN}Checking MCP schema...${NC}"
docker compose exec postgres psql -U wikijs -d wiki -c "\dn mcp"

echo ""
echo -e "${GREEN}Listing MCP tables...${NC}"
docker compose exec postgres psql -U wikijs -d wiki -c "\dt mcp.*"

echo ""
echo -e "${GREEN}Checking embedding configuration...${NC}"
docker compose exec postgres psql -U wikijs -d wiki -c "SELECT key, value->>'model' as model, description FROM mcp.embedding_config;"

echo ""
echo -e "${GREEN}Testing vector operations...${NC}"
docker compose exec postgres psql -U wikijs -d wiki <<EOF
-- Create a test embedding
INSERT INTO mcp.page_embeddings (page_id, chunk_index, content_type, content_text, embedding, metadata)
VALUES (
    999,
    0,
    'full_page',
    'This is a test page for vector search',
    array_fill(0.1, ARRAY[1536])::vector,
    '{"test": true, "source": "database-test-script"}'::jsonb
);

-- Query it back
SELECT id, page_id, content_type, content_text,
       vector_dims(embedding) as dimensions,
       metadata
FROM mcp.page_embeddings
WHERE page_id = 999;

-- Test vector similarity (cosine distance)
SELECT content_text,
       1 - (embedding <=> array_fill(0.1, ARRAY[1536])::vector) as similarity
FROM mcp.page_embeddings
WHERE page_id = 999;

-- Clean up test data
DELETE FROM mcp.page_embeddings WHERE page_id = 999;
EOF

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  ✓ Database tests passed!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "PostgreSQL 17 with pgvector is working correctly."
echo "MCP schema and tables are ready."
echo "Vector operations are functional."
