# Local Embedding Microservice

A FastAPI-based microservice for generating text embeddings using Sentence Transformers models. Designed for completely offline/airgapped operation.

## Features

- **Multiple Models**: Support for various Sentence Transformers models
- **REST API**: Simple HTTP API for embedding generation
- **Batch Processing**: Efficient batch embedding generation
- **Model Caching**: Models loaded once and kept in memory
- **Health Checks**: Built-in health monitoring
- **Docker Ready**: Containerized for easy deployment

## Quick Start

### Local Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run server
python app.py
```

### Docker

```bash
# Build
docker build -t local-embeddings .

# Run
docker run -p 8000:8000 local-embeddings
```

### Docker Compose (Integrated)

Already included in main `docker-compose.yml` - see main README.

## API Endpoints

### Health Check
```bash
GET /health

Response:
{
  "status": "healthy",
  "models_loaded": 1
}
```

### List Models
```bash
GET /models

Response:
{
  "loaded": ["all-MiniLM-L6-v2"],
  "available": ["all-MiniLM-L6-v2", "all-mpnet-base-v2", ...]
}
```

### Generate Embedding
```bash
POST /embed
Content-Type: application/json

{
  "text": "Your text here",
  "model": "all-MiniLM-L6-v2"  // optional
}

Response:
{
  "embedding": [0.123, -0.456, ...],
  "model": "all-MiniLM-L6-v2",
  "dimensions": 384
}
```

### Batch Generate Embeddings
```bash
POST /embed/batch
Content-Type: application/json

{
  "texts": ["Text 1", "Text 2", "Text 3"],
  "model": "all-MiniLM-L6-v2"  // optional
}

Response:
{
  "embeddings": [[...], [...], [...]],
  "model": "all-MiniLM-L6-v2",
  "dimensions": 384,
  "count": 3
}
```

### Preload Model
```bash
POST /preload/bge-base-en-v1.5

Response:
{
  "status": "success",
  "model": "bge-base-en-v1.5",
  "loaded_models": ["all-MiniLM-L6-v2", "bge-base-en-v1.5"]
}
```

## Supported Models

Default: `all-MiniLM-L6-v2`

### Small Models (Fast)
- **all-MiniLM-L6-v2**: 384 dims, 90MB
- **bge-small-en-v1.5**: 384 dims, 130MB

### Medium Models (Balanced)
- **all-mpnet-base-v2**: 768 dims, 420MB
- **bge-base-en-v1.5**: 768 dims, 440MB

### Large Models (Best Quality)
- **bge-large-en-v1.5**: 1024 dims, 1.3GB
- **gte-large**: 1024 dims, 1.3GB

## Configuration

### Environment Variables

- `DEFAULT_MODEL`: Model to load on startup (default: all-MiniLM-L6-v2)
- `PORT`: Server port (default: 8000)

### Example

```bash
docker run -p 8000:8000 \
  -e DEFAULT_MODEL=bge-base-en-v1.5 \
  local-embeddings
```

## Performance

### CPU Performance (embeddings/second)

- **all-MiniLM-L6-v2**: ~1000/s
- **bge-base-en-v1.5**: ~300/s
- **bge-large-en-v1.5**: ~100/s

### GPU Acceleration

For GPU support, modify Dockerfile to use CUDA base image:

```dockerfile
FROM nvidia/cuda:11.8.0-runtime-ubuntu22.04
```

And add PyTorch with CUDA to requirements:
```
torch==2.1.0+cu118
```

Performance improvement: **10-50x faster**

## Memory Requirements

- **all-MiniLM-L6-v2**: ~500MB RAM
- **bge-base-en-v1.5**: ~1.5GB RAM
- **bge-large-en-v1.5**: ~4GB RAM

## First-Time Model Download

Models are downloaded from HuggingFace on first use:

- **all-MiniLM-L6-v2**: ~90MB (30 seconds)
- **bge-base-en-v1.5**: ~440MB (2-3 minutes)
- **bge-large-en-v1.5**: ~1.3GB (5-10 minutes)

Subsequent starts use cached models (fast).

## Troubleshooting

### Out of Memory
Use smaller model or increase Docker memory limits.

### Slow First Start
First model download can take time. Be patient.

### Model Not Found
Ensure model name is correct. Check `/models` endpoint for available models.

## License

MIT

## Links

- [Sentence Transformers Documentation](https://www.sbert.net/)
- [HuggingFace Models](https://huggingface.co/models?library=sentence-transformers)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
