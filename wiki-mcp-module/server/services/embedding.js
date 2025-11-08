/**
 * Embedding Service
 *
 * Handles generation of vector embeddings using various providers
 * Supports:
 * - OpenAI (cloud, requires API key)
 * - Ollama (local, no API key needed)
 * - Python microservice (local, custom models)
 */

import https from 'https';
import { generateLocalEmbedding } from './embedding-local.js';

/**
 * Generate embeddings using OpenAI API
 * @param {string} text - Text to embed
 * @param {Object} options - Options for embedding
 * @returns {Promise<Array<number>>} Vector embedding
 */
async function generateOpenAIEmbedding(text, options = {}) {
  const {
    model = process.env.EMBEDDING_MODEL || 'text-embedding-3-small',
    dimensions = parseInt(process.env.VECTOR_DIMENSION || '1536')
  } = options;

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY not configured');
  }

  // Prepare request data
  const requestData = JSON.stringify({
    input: text,
    model: model,
    ...(model === 'text-embedding-3-small' || model === 'text-embedding-3-large'
      ? { dimensions }
      : {})
  });

  // Make HTTPS request to OpenAI
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.openai.com',
      port: 443,
      path: '/v1/embeddings',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(requestData)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);

          if (res.statusCode !== 200) {
            reject(new Error(`OpenAI API error: ${response.error?.message || 'Unknown error'}`));
            return;
          }

          if (!response.data || !response.data[0] || !response.data[0].embedding) {
            reject(new Error('Invalid response from OpenAI API'));
            return;
          }

          resolve(response.data[0].embedding);
        } catch (error) {
          reject(new Error(`Failed to parse OpenAI response: ${error.message}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(new Error(`OpenAI API request failed: ${error.message}`));
    });

    req.write(requestData);
    req.end();
  });
}

/**
 * Generate embedding using configured provider
 * @param {string} text - Text to embed
 * @param {Object} options - Options for embedding
 * @returns {Promise<Array<number>>} Vector embedding
 */
export async function generateEmbedding(text, options = {}) {
  if (!text || typeof text !== 'string') {
    throw new Error('Text must be a non-empty string');
  }

  // Clean and prepare text
  const cleanText = text.trim();
  if (cleanText.length === 0) {
    throw new Error('Text cannot be empty');
  }

  const provider = options.provider || process.env.EMBEDDING_PROVIDER || 'openai';

  switch (provider.toLowerCase()) {
    case 'openai':
      return generateOpenAIEmbedding(cleanText, options);

    case 'ollama':
    case 'python':
      return generateLocalEmbedding(cleanText, { ...options, provider });

    default:
      throw new Error(`Unsupported embedding provider: ${provider}. Supported: openai, ollama, python`);
  }
}

/**
 * Chunk text into smaller pieces for embedding
 * Uses sentence-based chunking with overlap
 * @param {string} text - Text to chunk
 * @param {Object} options - Chunking options
 * @returns {Array<Object>} Array of chunks with metadata
 */
export function chunkText(text, options = {}) {
  const {
    maxTokens = parseInt(process.env.VECTOR_CHUNK_SIZE || '6000'),
    overlapTokens = parseInt(process.env.VECTOR_CHUNK_OVERLAP || '200'),
    strategy = 'sentence' // 'sentence', 'paragraph', 'fixed'
  } = options;

  // Rough estimate: 1 token ≈ 4 characters for English
  const charsPerToken = 4;
  const maxChars = maxTokens * charsPerToken;
  const overlapChars = overlapTokens * charsPerToken;

  const chunks = [];

  if (text.length <= maxChars) {
    // Text is small enough, no chunking needed
    return [{
      index: 0,
      text: text,
      start: 0,
      end: text.length
    }];
  }

  if (strategy === 'sentence') {
    // Split by sentences
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    let currentChunk = '';
    let currentStart = 0;
    let chunkIndex = 0;

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i];
      const potentialChunk = currentChunk + sentence;

      if (potentialChunk.length > maxChars && currentChunk.length > 0) {
        // Save current chunk
        chunks.push({
          index: chunkIndex++,
          text: currentChunk.trim(),
          start: currentStart,
          end: currentStart + currentChunk.length
        });

        // Start new chunk with overlap
        const overlapStart = Math.max(0, currentChunk.length - overlapChars);
        currentChunk = currentChunk.substring(overlapStart) + sentence;
        currentStart = currentStart + overlapStart;
      } else {
        currentChunk = potentialChunk;
      }
    }

    // Add remaining chunk
    if (currentChunk.trim().length > 0) {
      chunks.push({
        index: chunkIndex,
        text: currentChunk.trim(),
        start: currentStart,
        end: currentStart + currentChunk.length
      });
    }
  } else if (strategy === 'paragraph') {
    // Split by paragraphs
    const paragraphs = text.split(/\n\n+/);
    let currentChunk = '';
    let currentStart = 0;
    let chunkIndex = 0;

    for (const paragraph of paragraphs) {
      const potentialChunk = currentChunk + (currentChunk ? '\n\n' : '') + paragraph;

      if (potentialChunk.length > maxChars && currentChunk.length > 0) {
        chunks.push({
          index: chunkIndex++,
          text: currentChunk.trim(),
          start: currentStart,
          end: currentStart + currentChunk.length
        });

        currentChunk = paragraph;
        currentStart += currentChunk.length;
      } else {
        currentChunk = potentialChunk;
      }
    }

    if (currentChunk.trim().length > 0) {
      chunks.push({
        index: chunkIndex,
        text: currentChunk.trim(),
        start: currentStart,
        end: currentStart + currentChunk.length
      });
    }
  } else {
    // Fixed-size chunking with overlap
    let start = 0;
    let chunkIndex = 0;

    while (start < text.length) {
      const end = Math.min(start + maxChars, text.length);
      chunks.push({
        index: chunkIndex++,
        text: text.substring(start, end),
        start,
        end
      });
      start += maxChars - overlapChars;
    }
  }

  return chunks;
}

/**
 * Batch generate embeddings for multiple texts
 * @param {Array<string>} texts - Array of texts to embed
 * @param {Object} options - Options for embedding
 * @returns {Promise<Array<Array<number>>>} Array of embeddings
 */
export async function generateEmbeddingsBatch(texts, options = {}) {
  const {
    batchSize = 100, // Process in batches to avoid rate limits
    delayMs = 100 // Delay between batches
  } = options;

  const embeddings = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);

    // Generate embeddings in parallel within batch
    const batchEmbeddings = await Promise.all(
      batch.map(text => generateEmbedding(text, options))
    );

    embeddings.push(...batchEmbeddings);

    // Add delay between batches to respect rate limits
    if (i + batchSize < texts.length && delayMs > 0) {
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }

  return embeddings;
}

/**
 * Calculate cosine similarity between two vectors
 * @param {Array<number>} a - First vector
 * @param {Array<number>} b - Second vector
 * @returns {number} Similarity score between -1 and 1
 */
export function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) {
    throw new Error('Vectors must have the same dimensions');
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (normA * normB);
}
