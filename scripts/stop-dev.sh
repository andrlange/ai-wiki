#!/bin/bash

# Stop the AI-Wiki Docker stack

set -e

# Colors
BLUE='\033[0;34m'
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${BLUE}Stopping AI-Wiki services...${NC}"

cd "$(dirname "$0")/../docker"

docker compose down

echo -e "${GREEN}✓ Services stopped${NC}"
echo ""
echo "Data is preserved in Docker volumes."
echo "To remove volumes and delete all data, run:"
echo "  docker compose down -v"
