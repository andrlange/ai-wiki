#!/bin/bash
#
# Vector Search Test Script
# Tests Phase 3 vector search functionality
#

set -e

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# MCP Server URL
MCP_URL="${MCP_URL:-http://localhost:3001}"

echo "Testing Vector Search (Phase 3) at: $MCP_URL"
echo "================================================"

# Check if vector search is enabled
echo -e "\n${BLUE}Checking if vector search is enabled...${NC}"
response=$(curl -s "$MCP_URL/mcp")
vector_enabled=$(echo "$response" | jq -r '.features.vectorSearch')

if [ "$vector_enabled" != "true" ]; then
    echo -e "${YELLOW}⚠ Vector search is not enabled${NC}"
    echo ""
    echo "To enable vector search:"
    echo "1. Edit .env file and set:"
    echo "   VECTOR_ENABLED=true"
    echo "   OPENAI_API_KEY=your-api-key-here"
    echo ""
    echo "2. Restart MCP server:"
    echo "   cd docker && docker compose restart mcp-server"
    echo ""
    exit 1
fi

echo -e "${GREEN}✓ Vector search enabled${NC}"

# Test vectorization stats
test_endpoint() {
    local name=$1
    local method=$2
    local endpoint=$3
    local data=$4

    echo -e "\n${YELLOW}Testing: $name${NC}"
    echo "  $method $endpoint"

    if [ "$method" = "GET" ]; then
        response=$(curl -s "$MCP_URL$endpoint")
    else
        response=$(curl -s -X "$method" "$MCP_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data")
    fi

    if echo "$response" | jq . > /dev/null 2>&1; then
        # Check for errors
        if echo "$response" | jq -e '.error' > /dev/null 2>&1; then
            error_code=$(echo "$response" | jq -r '.error.code')
            error_msg=$(echo "$response" | jq -r '.error.message')
            echo -e "  ${RED}✗ Error: $error_code${NC}"
            echo "    $error_msg"
            return 1
        else
            echo -e "  ${GREEN}✓ Success${NC}"
            echo "$response" | jq '.' | head -20
            return 0
        fi
    else
        echo -e "  ${RED}✗ Failed - Invalid JSON response${NC}"
        echo "$response"
        return 1
    fi
}

# Test vectorization statistics
test_endpoint "Vectorization Statistics" "GET" "/mcp/vectorization/stats"

# Test queue status
test_endpoint "Queue Status" "GET" "/mcp/vectorization/queue"

# Check if there are any pages to vectorize
page_count=$(curl -s "$MCP_URL/mcp/resources?limit=1" | jq -r '.pagination.total')

if [ "$page_count" = "0" ]; then
    echo -e "\n${YELLOW}⚠ No pages found in wiki${NC}"
    echo "Please create some pages in Wiki.js before testing vector search"
    echo "Visit http://localhost:3000 to create pages"
    exit 1
fi

echo -e "\n${GREEN}Found $page_count pages in wiki${NC}"

# Get first page ID
first_page=$(curl -s "$MCP_URL/mcp/resources?limit=1" | jq -r '.resources[0].metadata.id')

if [ "$first_page" != "null" ] && [ -n "$first_page" ]; then
    echo -e "\n${BLUE}Testing with page ID: $first_page${NC}"

    # Test queueing a page
    test_endpoint "Queue Page for Vectorization" "POST" \
        "/mcp/vectorization/queue/$first_page" \
        '{"operation":"create"}'

    # Test immediate vectorization (only if OPENAI_API_KEY is set)
    if [ -n "$OPENAI_API_KEY" ]; then
        echo -e "\n${BLUE}Testing immediate vectorization...${NC}"
        test_endpoint "Vectorize Page Immediately" "POST" \
            "/mcp/vectorization/vectorize/$first_page" \
            '{}'

        # Wait a bit for vectorization to complete
        sleep 2

        # Test semantic search
        echo -e "\n${BLUE}Testing semantic search...${NC}"
        test_endpoint "Semantic Search" "POST" \
            "/mcp/search/semantic" \
            '{"query":"test","limit":5,"threshold":0.5}'

        # Test hybrid search
        echo -e "\n${BLUE}Testing hybrid search...${NC}"
        test_endpoint "Hybrid Search" "POST" \
            "/mcp/search/hybrid" \
            '{"query":"test","limit":5,"weights":{"vector":0.6,"keyword":0.4}}'
    else
        echo -e "\n${YELLOW}⚠ OPENAI_API_KEY not set, skipping live vectorization tests${NC}"
        echo "  Set OPENAI_API_KEY in .env to test actual vectorization"
    fi
fi

# Test queue all pages
echo -e "\n${BLUE}Testing queue all pages...${NC}"
test_endpoint "Queue All Pages" "POST" \
    "/mcp/vectorization/queue-all" \
    '{}'

# Show final statistics
echo -e "\n${BLUE}Final Statistics:${NC}"
test_endpoint "Final Stats" "GET" "/mcp/vectorization/stats"

echo ""
echo "================================================"
echo -e "${GREEN}Vector search tests completed!${NC}"
echo ""
echo "Next steps:"
echo "1. If you have OPENAI_API_KEY set, run the background worker:"
echo "   docker compose exec mcp-server npm run worker"
echo ""
echo "2. Or process the queue manually:"
echo "   curl -X POST $MCP_URL/mcp/vectorization/process \\"
echo "     -H 'Content-Type: application/json' \\"
echo "     -d '{\"limit\":10}'"
echo ""
