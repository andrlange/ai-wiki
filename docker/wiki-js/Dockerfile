# Custom Wiki.js image with MCP server extension
# Currently uses the official Wiki.js image as base
# Will be extended with MCP module in Phase 2

FROM ghcr.io/requarks/wiki:2

# Install additional dependencies for MCP server
RUN apk add --no-cache \
    python3 \
    py3-pip \
    build-base \
    git

# Create directory for custom modules
RUN mkdir -p /wiki/server/modules/custom

# Copy MCP module (will be implemented in Phase 2)
# COPY ../../wiki-mcp-module /wiki/server/modules/mcp

# Install Node.js dependencies for MCP module (when ready)
# RUN cd /wiki/server/modules/mcp && npm install

# Expose MCP server port (in addition to Wiki.js port 3000)
EXPOSE 3000 3001

# Use the default Wiki.js entrypoint
# The entrypoint will be: node server
CMD ["node", "server"]
