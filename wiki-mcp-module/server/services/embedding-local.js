/**
 * Local Embedding Service
 *
 * Supports local/airgapped embedding generation using:
 * - Ollama (recommended for ease of use)
 * - Python microservice (for maximum flexibility)
 * - ONNX Runtime (future)
 */

import http from 'http';
import https from 'https';

/**
 * Generate embeddings using Ollama
 * @param {string} text - Text to embed
 * @param {Object} options - Options for embedding
 * @returns {Promise<Array<number>>} Vector embedding
 */
async function generateOllamaEmbedding(text, options = {}) {
  const {
    model = process.env.OLLAMA_MODEL || 'nomic-embed-text',
    host = process.env.OLLAMA_HOST || 'http://localhost:11434'
  } = options;

  // Parse host to determine protocol
  const useHttps = host.startsWith('https://');
  const hostUrl = new URL(host);
  const protocol = useHttps ? https : http;

  const requestData = JSON.stringify({
    model: model,
    prompt: text
  });

  return new Promise((resolve, reject) => {
    const options = {
      hostname: hostUrl.hostname,
      port: hostUrl.port || (useHttps ? 443 : 80),
      path: '/api/embeddings',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestData)
      }
    };

    const req = protocol.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);

          if (res.statusCode !== 200) {
            reject(new Error(`Ollama API error: ${response.error || 'Unknown error'}`));
            return;
          }

          if (!response.embedding) {
            reject(new Error('Invalid response from Ollama API'));
            return;
          }

          resolve(response.embedding);
        } catch (error) {
          reject(new Error(`Failed to parse Ollama response: ${error.message}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(new Error(`Ollama API request failed: ${error.message}`));
    });

    req.write(requestData);
    req.end();
  });
}

/**
 * Generate embeddings using Python microservice
 * @param {string} text - Text to embed
 * @param {Object} options - Options for embedding
 * @returns {Promise<Array<number>>} Vector embedding
 */
async function generatePythonEmbedding(text, options = {}) {
  const {
    model = process.env.PYTHON_EMBEDDING_MODEL || 'all-MiniLM-L6-v2',
    host = process.env.PYTHON_EMBEDDING_HOST || 'http://localhost:8000'
  } = options;

  const useHttps = host.startsWith('https://');
  const hostUrl = new URL(host);
  const protocol = useHttps ? https : http;

  const requestData = JSON.stringify({
    text: text,
    model: model
  });

  return new Promise((resolve, reject) => {
    const options = {
      hostname: hostUrl.hostname,
      port: hostUrl.port || (useHttps ? 443 : 80),
      path: '/embed',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(requestData)
      }
    };

    const req = protocol.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);

          if (res.statusCode !== 200) {
            reject(new Error(`Python service error: ${response.error || 'Unknown error'}`));
            return;
          }

          if (!response.embedding) {
            reject(new Error('Invalid response from Python embedding service'));
            return;
          }

          resolve(response.embedding);
        } catch (error) {
          reject(new Error(`Failed to parse Python service response: ${error.message}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(new Error(`Python service request failed: ${error.message}`));
    });

    req.write(requestData);
    req.end();
  });
}

/**
 * Generate embedding using configured local provider
 * @param {string} text - Text to embed
 * @param {Object} options - Options for embedding
 * @returns {Promise<Array<number>>} Vector embedding
 */
export async function generateLocalEmbedding(text, options = {}) {
  if (!text || typeof text !== 'string') {
    throw new Error('Text must be a non-empty string');
  }

  const cleanText = text.trim();
  if (cleanText.length === 0) {
    throw new Error('Text cannot be empty');
  }

  const provider = options.provider || process.env.LOCAL_EMBEDDING_PROVIDER || 'ollama';

  switch (provider.toLowerCase()) {
    case 'ollama':
      return generateOllamaEmbedding(cleanText, options);

    case 'python':
      return generatePythonEmbedding(cleanText, options);

    default:
      throw new Error(`Unsupported local embedding provider: ${provider}`);
  }
}

/**
 * Get embedding dimensions for a local model
 * @param {string} provider - Provider name
 * @param {string} model - Model name
 * @returns {number} Dimension count
 */
export function getLocalEmbeddingDimensions(provider, model) {
  const dimensionMap = {
    ollama: {
      'nomic-embed-text': 768,
      'mxbai-embed-large': 1024,
      'all-minilm': 384,
      'default': 768
    },
    python: {
      'all-MiniLM-L6-v2': 384,
      'all-mpnet-base-v2': 768,
      'bge-small-en-v1.5': 384,
      'bge-base-en-v1.5': 768,
      'bge-large-en-v1.5': 1024,
      'gte-base': 768,
      'gte-large': 1024,
      'default': 384
    }
  };

  const providerMap = dimensionMap[provider.toLowerCase()];
  if (!providerMap) {
    return 768; // Default fallback
  }

  return providerMap[model] || providerMap['default'];
}
