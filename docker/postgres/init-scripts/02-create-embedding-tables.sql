-- Create tables for vector embeddings storage
-- This schema supports multi-level vectorization (page, section, title)

-- Main embeddings table
CREATE TABLE IF NOT EXISTS mcp.page_embeddings (
    id SERIAL PRIMARY KEY,
    page_id INTEGER NOT NULL,
    chunk_index INTEGER NOT NULL DEFAULT 0,
    content_type VARCHAR(50) NOT NULL, -- 'full_page', 'section', 'title', 'metadata'
    content_text TEXT, -- Original text that was embedded
    embedding VECTOR(1536), -- Default to OpenAI text-embedding-3-small dimensions
    metadata JSONB DEFAULT '{}', -- Additional metadata (section title, tags, etc.)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_content_type CHECK (content_type IN ('full_page', 'section', 'title', 'metadata'))
);

-- Create indexes for efficient queries
-- Vector similarity index using HNSW (Hierarchical Navigable Small World)
CREATE INDEX IF NOT EXISTS idx_page_embeddings_vector_hnsw
    ON mcp.page_embeddings
    USING hnsw (embedding vector_cosine_ops)
    WITH (m = 16, ef_construction = 64);

-- Index for page lookups
CREATE INDEX IF NOT EXISTS idx_page_embeddings_page_id
    ON mcp.page_embeddings(page_id);

-- Index for content type filtering
CREATE INDEX IF NOT EXISTS idx_page_embeddings_content_type
    ON mcp.page_embeddings(content_type);

-- GIN index for metadata JSONB queries
CREATE INDEX IF NOT EXISTS idx_page_embeddings_metadata
    ON mcp.page_embeddings
    USING gin (metadata jsonb_path_ops);

-- Composite index for common queries
CREATE INDEX IF NOT EXISTS idx_page_embeddings_page_type
    ON mcp.page_embeddings(page_id, content_type);

-- Add comments for documentation
COMMENT ON TABLE mcp.page_embeddings IS 'Stores vector embeddings for wiki pages with support for chunking and multi-level embeddings';
COMMENT ON COLUMN mcp.page_embeddings.page_id IS 'Reference to the Wiki.js page ID (soft reference as Wiki.js uses its own schema)';
COMMENT ON COLUMN mcp.page_embeddings.chunk_index IS 'Index of the chunk for large pages that need to be split';
COMMENT ON COLUMN mcp.page_embeddings.content_type IS 'Type of content: full_page, section, title, or metadata';
COMMENT ON COLUMN mcp.page_embeddings.embedding IS 'Vector embedding (default 1536 dimensions for text-embedding-3-small)';
COMMENT ON COLUMN mcp.page_embeddings.metadata IS 'Additional metadata like section title, tags, page path, etc.';

-- Create embedding configuration table
CREATE TABLE IF NOT EXISTS mcp.embedding_config (
    id SERIAL PRIMARY KEY,
    key VARCHAR(100) UNIQUE NOT NULL,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default configuration
INSERT INTO mcp.embedding_config (key, value, description) VALUES
    ('model', '{"provider": "openai", "model": "text-embedding-3-small", "dimensions": 1536}', 'Current embedding model configuration'),
    ('chunking', '{"max_tokens": 6000, "overlap_tokens": 200, "strategy": "sentence"}', 'Text chunking strategy'),
    ('indexing', '{"index_type": "hnsw", "m": 16, "ef_construction": 64}', 'Vector index configuration'),
    ('search', '{"default_limit": 10, "similarity_threshold": 0.7, "hybrid_weights": {"vector": 0.6, "keyword": 0.4}}', 'Search configuration')
ON CONFLICT (key) DO NOTHING;

COMMENT ON TABLE mcp.embedding_config IS 'Configuration for embedding generation and search';

-- Create a table to track vectorization status
CREATE TABLE IF NOT EXISTS mcp.vectorization_queue (
    id SERIAL PRIMARY KEY,
    page_id INTEGER NOT NULL,
    operation VARCHAR(20) NOT NULL, -- 'create', 'update', 'delete'
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT valid_operation CHECK (operation IN ('create', 'update', 'delete')),
    CONSTRAINT valid_status CHECK (status IN ('pending', 'processing', 'completed', 'failed'))
);

CREATE INDEX IF NOT EXISTS idx_vectorization_queue_status
    ON mcp.vectorization_queue(status, created_at);

CREATE INDEX IF NOT EXISTS idx_vectorization_queue_page_id
    ON mcp.vectorization_queue(page_id);

COMMENT ON TABLE mcp.vectorization_queue IS 'Queue for tracking pages that need vectorization';

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION mcp.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for page_embeddings
CREATE TRIGGER update_page_embeddings_updated_at
    BEFORE UPDATE ON mcp.page_embeddings
    FOR EACH ROW
    EXECUTE FUNCTION mcp.update_updated_at_column();

-- Create trigger for embedding_config
CREATE TRIGGER update_embedding_config_updated_at
    BEFORE UPDATE ON mcp.embedding_config
    FOR EACH ROW
    EXECUTE FUNCTION mcp.update_updated_at_column();

-- Create a view for easy embedding statistics
CREATE OR REPLACE VIEW mcp.embedding_stats AS
SELECT
    content_type,
    COUNT(*) as total_embeddings,
    COUNT(DISTINCT page_id) as unique_pages,
    AVG(chunk_index) as avg_chunks_per_page,
    MAX(created_at) as last_created,
    MAX(updated_at) as last_updated
FROM mcp.page_embeddings
GROUP BY content_type;

COMMENT ON VIEW mcp.embedding_stats IS 'Statistics about stored embeddings';

-- Grant permissions
GRANT ALL ON ALL TABLES IN SCHEMA mcp TO wikijs;
GRANT ALL ON ALL SEQUENCES IN SCHEMA mcp TO wikijs;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA mcp TO wikijs;

-- Log successful initialization
DO $$
BEGIN
    RAISE NOTICE 'Vector embedding tables created successfully';
    RAISE NOTICE 'Indexes created: HNSW for vector similarity, B-tree for page lookups';
    RAISE NOTICE 'Configuration defaults loaded';
END $$;
