"""
Local Embedding Microservice

A simple FastAPI service for generating embeddings using
Sentence Transformers models. Runs completely offline.

Supported models:
- all-MiniLM-L6-v2 (384 dims) - Fast, balanced
- all-mpnet-base-v2 (768 dims) - Better quality
- bge-small-en-v1.5 (384 dims) - Good performance
- bge-base-en-v1.5 (768 dims) - Better performance
- bge-large-en-v1.5 (1024 dims) - Best performance
"""

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
from typing import List, Optional
import logging
import os

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Local Embedding Service", version="1.0.0")

# Model cache
models = {}

# Default model
DEFAULT_MODEL = os.getenv("DEFAULT_MODEL", "all-MiniLM-L6-v2")

# Preload default model
logger.info(f"Loading default model: {DEFAULT_MODEL}")
models[DEFAULT_MODEL] = SentenceTransformer(DEFAULT_MODEL)
logger.info(f"Model loaded successfully")


class EmbeddingRequest(BaseModel):
    text: str
    model: Optional[str] = DEFAULT_MODEL


class BatchEmbeddingRequest(BaseModel):
    texts: List[str]
    model: Optional[str] = DEFAULT_MODEL


class EmbeddingResponse(BaseModel):
    embedding: List[float]
    model: str
    dimensions: int


class BatchEmbeddingResponse(BaseModel):
    embeddings: List[List[float]]
    model: str
    dimensions: int
    count: int


def get_model(model_name: str) -> SentenceTransformer:
    """Load or retrieve cached model"""
    if model_name not in models:
        logger.info(f"Loading model: {model_name}")
        try:
            models[model_name] = SentenceTransformer(model_name)
            logger.info(f"Model {model_name} loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load model {model_name}: {e}")
            raise HTTPException(
                status_code=400,
                detail=f"Failed to load model {model_name}: {str(e)}"
            )
    return models[model_name]


@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "local-embedding-service",
        "default_model": DEFAULT_MODEL,
        "loaded_models": list(models.keys())
    }


@app.get("/health")
async def health():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "models_loaded": len(models)
    }


@app.get("/models")
async def list_models():
    """List available and loaded models"""
    return {
        "loaded": list(models.keys()),
        "available": [
            "all-MiniLM-L6-v2",
            "all-mpnet-base-v2",
            "bge-small-en-v1.5",
            "bge-base-en-v1.5",
            "bge-large-en-v1.5",
            "gte-base",
            "gte-large"
        ]
    }


@app.post("/embed", response_model=EmbeddingResponse)
async def embed_text(request: EmbeddingRequest):
    """Generate embedding for a single text"""
    try:
        model = get_model(request.model)
        embedding = model.encode(request.text, convert_to_numpy=True)

        return EmbeddingResponse(
            embedding=embedding.tolist(),
            model=request.model,
            dimensions=len(embedding)
        )
    except Exception as e:
        logger.error(f"Embedding generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/embed/batch", response_model=BatchEmbeddingResponse)
async def embed_batch(request: BatchEmbeddingRequest):
    """Generate embeddings for multiple texts"""
    try:
        model = get_model(request.model)
        embeddings = model.encode(request.texts, convert_to_numpy=True)

        return BatchEmbeddingResponse(
            embeddings=[emb.tolist() for emb in embeddings],
            model=request.model,
            dimensions=len(embeddings[0]),
            count=len(embeddings)
        )
    except Exception as e:
        logger.error(f"Batch embedding generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/preload/{model_name}")
async def preload_model(model_name: str):
    """Preload a model into memory"""
    try:
        get_model(model_name)
        return {
            "status": "success",
            "model": model_name,
            "loaded_models": list(models.keys())
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
