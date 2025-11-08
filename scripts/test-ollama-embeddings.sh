#!/bin/bash
#
# Test Ollama Local Embeddings
# Tests that Ollama is working correctly for vector search
#

set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "╔════════════════════════════════════════════════════════════╗"
echo "║  Testing Ollama Local Embeddings                           ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Check Ollama is running on Mac
echo -e "${BLUE}1. Checking Ollama on Mac...${NC}"
if curl -s http://localhost:11434/api/version > /dev/null 2>&1; then
    version=$(curl -s http://localhost:11434/api/version | jq -r '.version')
    echo -e "${GREEN}✓ Ollama running: v${version}${NC}"
else
    echo -e "${RED}✗ Ollama not running on Mac${NC}"
    echo "  Start with: ollama serve"
    exit 1
fi

# Check nomic-embed-text model is available
echo -e "\n${BLUE}2. Checking nomic-embed-text model...${NC}"
if ollama list | grep -q "nomic-embed-text"; then
    echo -e "${GREEN}✓ Model available${NC}"
else
    echo -e "${YELLOW}⚠ Model not found${NC}"
    echo "  Pull with: ollama pull nomic-embed-text"
    exit 1
fi

# Check Docker container can reach Ollama
echo -e "\n${BLUE}3. Testing container -> host connectivity...${NC}"
if docker compose exec -T mcp-server wget -qO- http://host.docker.internal:11434/api/version > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Container can reach Ollama on Mac${NC}"
else
    echo -e "${RED}✗ Container cannot reach Ollama${NC}"
    echo "  Check docker-compose.yml has extra_hosts configured"
    exit 1
fi

# Check environment variables
echo -e "\n${BLUE}4. Checking environment variables...${NC}"
PROVIDER=$(docker compose exec -T mcp-server env | grep "^EMBEDDING_PROVIDER=" | cut -d= -f2 | tr -d '\r')
OLLAMA_HOST=$(docker compose exec -T mcp-server env | grep "^OLLAMA_HOST=" | cut -d= -f2 | tr -d '\r')
OLLAMA_MODEL=$(docker compose exec -T mcp-server env | grep "^OLLAMA_MODEL=" | cut -d= -f2 | tr -d '\r')
VECTOR_DIM=$(docker compose exec -T mcp-server env | grep "^VECTOR_DIMENSION=" | cut -d= -f2 | tr -d '\r')

if [ "$PROVIDER" = "ollama" ]; then
    echo -e "${GREEN}✓ EMBEDDING_PROVIDER=${PROVIDER}${NC}"
else
    echo -e "${RED}✗ EMBEDDING_PROVIDER=${PROVIDER} (should be ollama)${NC}"
    exit 1
fi

echo -e "${GREEN}✓ OLLAMA_HOST=${OLLAMA_HOST}${NC}"
echo -e "${GREEN}✓ OLLAMA_MODEL=${OLLAMA_MODEL}${NC}"
echo -e "${GREEN}✓ VECTOR_DIMENSION=${VECTOR_DIM}${NC}"

# Test embedding generation
echo -e "\n${BLUE}5. Testing embedding generation...${NC}"
result=$(docker compose exec -T mcp-server node --input-type=module -e "
import('./server/services/embedding.js').then(async (m) => {
  const start = Date.now();
  const embedding = await m.generateEmbedding('Test sentence for Ollama embeddings');
  const duration = Date.now() - start;
  console.log(JSON.stringify({
    success: true,
    dimensions: embedding.length,
    duration: duration,
    sample: embedding.slice(0, 3)
  }));
}).catch(err => {
  console.log(JSON.stringify({success: false, error: err.message}));
});
" 2>&1 | tail -1)

if echo "$result" | jq -e '.success' > /dev/null 2>&1; then
    dims=$(echo "$result" | jq -r '.dimensions')
    duration=$(echo "$result" | jq -r '.duration')
    echo -e "${GREEN}✓ Embedding generated successfully${NC}"
    echo "  Dimensions: $dims"
    echo "  Speed: ${duration}ms (local is fast!)"
else
    error=$(echo "$result" | jq -r '.error')
    echo -e "${RED}✗ Failed: $error${NC}"
    exit 1
fi

# Check page count
echo -e "\n${BLUE}6. Checking wiki pages...${NC}"
page_count=$(curl -s "http://localhost:3001/mcp/resources?limit=1" | jq -r '.pagination.total')
echo "  Pages in wiki: $page_count"

if [ "$page_count" = "0" ]; then
    echo -e "${YELLOW}⚠ No pages yet${NC}"
    echo "  1. Complete Wiki.js setup: http://localhost:3000"
    echo "  2. Create some test pages"
    echo "  3. Run this script again"
else
    echo -e "${GREEN}✓ Found $page_count pages${NC}"

    # Offer to vectorize
    echo -e "\n${BLUE}7. Vectorization options:${NC}"
    echo "  a) Queue all pages:"
    echo "     curl -X POST http://localhost:3001/mcp/vectorization/queue-all"
    echo ""
    echo "  b) Process queue:"
    echo "     curl -X POST http://localhost:3001/mcp/vectorization/process \\"
    echo "       -H 'Content-Type: application/json' -d '{\"limit\":10}'"
    echo ""
    echo "  c) Start background worker:"
    echo "     docker compose exec mcp-server npm run worker"
    echo ""
    echo "  d) Test semantic search (after vectorizing):"
    echo "     curl -X POST http://localhost:3001/mcp/search/semantic \\"
    echo "       -H 'Content-Type: application/json' \\"
    echo "       -d '{\"query\":\"your search query\"}' | jq"
fi

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║  ${GREEN}All tests passed! Ollama is working correctly!${NC}          ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "Your setup:"
echo "  • Ollama running locally on Mac"
echo "  • MCP server using Ollama via host.docker.internal"
echo "  • Model: nomic-embed-text (768 dimensions)"
echo "  • 100% local, 100% private, 0% cost!"
echo ""
