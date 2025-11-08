#!/bin/bash

# AI-Wiki Development Startup Script
# Starts the Docker stack and displays helpful information

set -e

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  AI-Wiki Development Environment${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${YELLOW}Error: Docker is not running. Please start Docker first.${NC}"
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${YELLOW}Warning: .env file not found. Creating from .env.example...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✓ Created .env file. Please review and update values if needed.${NC}"
fi

# Navigate to docker directory
cd "$(dirname "$0")/../docker"

# Build and start services
echo -e "${BLUE}Building Docker images...${NC}"
docker compose build

echo -e "${BLUE}Starting services...${NC}"
docker compose up -d

# Wait for services to be healthy
echo -e "${BLUE}Waiting for services to be ready...${NC}"
sleep 5

# Check service status
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Services Status${NC}"
echo -e "${GREEN}========================================${NC}"
docker compose ps

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Access Information${NC}"
echo -e "${GREEN}========================================${NC}"
echo -e "Wiki.js:      ${BLUE}http://localhost:3000${NC}"
echo -e "PostgreSQL:   ${BLUE}localhost:5432${NC}"
echo -e "              User: wikijs"
echo -e "              Database: wiki"
echo ""
echo -e "For pgAdmin:  ${BLUE}docker compose --profile dev up -d${NC}"
echo -e "              Then: ${BLUE}http://localhost:5050${NC}"
echo ""

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Useful Commands${NC}"
echo -e "${GREEN}========================================${NC}"
echo -e "View logs:         ${BLUE}docker compose logs -f${NC}"
echo -e "Stop services:     ${BLUE}docker compose down${NC}"
echo -e "Restart:           ${BLUE}docker compose restart${NC}"
echo -e "Rebuild:           ${BLUE}docker compose up -d --build${NC}"
echo ""

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  Next Steps${NC}"
echo -e "${GREEN}========================================${NC}"
echo "1. Open http://localhost:3000 in your browser"
echo "2. Complete the Wiki.js setup wizard"
echo "3. Create some test wiki pages"
echo "4. Proceed to Phase 2: MCP server implementation"
echo ""

echo -e "${BLUE}To view logs, run: ${YELLOW}docker compose logs -f${NC}"
