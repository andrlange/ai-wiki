#!/bin/bash
#
# MCP Endpoints Test Script
# Tests all MCP server endpoints to verify functionality
#

set -e

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# MCP Server URL
MCP_URL="${MCP_URL:-http://localhost:3001}"

echo "Testing MCP Server endpoints at: $MCP_URL"
echo "================================================"

# Function to test an endpoint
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
        echo -e "  ${GREEN}✓ Success${NC}"
        echo "$response" | jq '.' | head -20
    else
        echo -e "  ${RED}✗ Failed - Invalid JSON response${NC}"
        echo "$response"
        return 1
    fi
}

# Test health endpoint
test_endpoint "Health Check" "GET" "/health"

# Test MCP info endpoint
test_endpoint "MCP Server Info" "GET" "/mcp"

# Test resources list
test_endpoint "List Resources" "GET" "/mcp/resources?limit=5"

# Test wiki structure
test_endpoint "Wiki Structure" "GET" "/mcp/structure"

# Test full-text search
test_endpoint "Full-text Search" "POST" "/mcp/search/fulltext" \
    '{"query":"test","limit":5}'

# Test page content (should return 404)
echo -e "\n${YELLOW}Testing: Page Content (404 expected)${NC}"
echo "  GET /mcp/pages/999/content"
response=$(curl -s "$MCP_URL/mcp/pages/999/content")
if echo "$response" | jq -e '.error.code == "PAGE_NOT_FOUND"' > /dev/null 2>&1; then
    echo -e "  ${GREEN}✓ Success - Correct error handling${NC}"
    echo "$response" | jq '.'
else
    echo -e "  ${RED}✗ Failed - Unexpected response${NC}"
    echo "$response" | jq '.'
fi

# Test page metadata (should return 404)
echo -e "\n${YELLOW}Testing: Page Metadata (404 expected)${NC}"
echo "  GET /mcp/pages/999/metadata"
response=$(curl -s "$MCP_URL/mcp/pages/999/metadata")
if echo "$response" | jq -e '.error.code == "PAGE_NOT_FOUND"' > /dev/null 2>&1; then
    echo -e "  ${GREEN}✓ Success - Correct error handling${NC}"
    echo "$response" | jq '.'
else
    echo -e "  ${RED}✗ Failed - Unexpected response${NC}"
    echo "$response" | jq '.'
fi

# Test batch pages endpoint
test_endpoint "Batch Get Pages" "POST" "/mcp/pages/batch" \
    '{"ids":[1,2,3]}'

# Test semantic search (should return 501 - not implemented)
echo -e "\n${YELLOW}Testing: Semantic Search (501 expected)${NC}"
echo "  POST /mcp/search/semantic"
response=$(curl -s -X POST "$MCP_URL/mcp/search/semantic" \
    -H "Content-Type: application/json" \
    -d '{"query":"test"}')
if echo "$response" | jq -e '.error.code == "FEATURE_NOT_ENABLED"' > /dev/null 2>&1; then
    echo -e "  ${GREEN}✓ Success - Feature correctly disabled${NC}"
    echo "$response" | jq '.'
else
    echo -e "  ${RED}✗ Failed - Unexpected response${NC}"
    echo "$response" | jq '.'
fi

echo ""
echo "================================================"
echo -e "${GREEN}All tests completed!${NC}"
echo ""
echo "Note: Empty results are expected for a fresh database."
echo "To test with actual data, create some pages in Wiki.js"
echo "and run this script again."
