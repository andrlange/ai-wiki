-- Initialize pgvector extension
-- This script runs automatically when the PostgreSQL container first starts

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Verify installation
SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';

-- Create schema for MCP-specific tables
CREATE SCHEMA IF NOT EXISTS mcp;

-- Grant permissions
GRANT ALL ON SCHEMA mcp TO wikijs;
GRANT ALL ON ALL TABLES IN SCHEMA mcp TO wikijs;
ALTER DEFAULT PRIVILEGES IN SCHEMA mcp GRANT ALL ON TABLES TO wikijs;

-- Add comment
COMMENT ON SCHEMA mcp IS 'Schema for MCP server tables including vector embeddings';

-- Log successful initialization
DO $$
BEGIN
    RAISE NOTICE 'pgvector extension installed successfully';
    RAISE NOTICE 'MCP schema created and ready';
END $$;
