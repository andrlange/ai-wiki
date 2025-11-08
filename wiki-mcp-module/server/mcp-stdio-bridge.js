#!/usr/bin/env node

/**
 * MCP stdio Bridge
 *
 * Bridges MCP JSON-RPC protocol (stdio) to the HTTP REST API
 * This allows Claude Code to communicate with the wiki MCP server via stdio
 */

import { createInterface } from 'readline';
import http from 'http';
import { URL } from 'url';

const API_BASE_URL = process.env.MCP_API_URL || 'http://localhost:3001';
const API_KEY = process.env.MCP_API_KEY || '';

// JSON-RPC 2.0 response helper
function jsonRpcResponse(id, result) {
  return JSON.stringify({
    jsonrpc: '2.0',
    id,
    result
  });
}

function jsonRpcError(id, code, message, data = null) {
  return JSON.stringify({
    jsonrpc: '2.0',
    id,
    error: {
      code,
      message,
      ...(data && { data })
    }
  });
}

// HTTP request helper using native Node.js http module
async function apiRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${API_BASE_URL}${path}`);

    const options = {
      hostname: url.hostname,
      port: url.port || 80,
      path: url.pathname + url.search,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(API_KEY && { 'Authorization': `Bearer ${API_KEY}` })
      },
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 400) {
            reject(new Error(parsed.error?.message || `HTTP ${res.statusCode}`));
          } else {
            resolve(parsed);
          }
        } catch (err) {
          reject(new Error(`Failed to parse response: ${err.message}`));
        }
      });
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }

    req.end();
  });
}

// MCP Protocol handlers
async function handleInitialize(params) {
  // Get server capabilities from the API
  const serverInfo = await apiRequest('GET', '/mcp');

  return {
    protocolVersion: '2024-11-05',
    capabilities: serverInfo.capabilities,
    serverInfo: serverInfo.server
  };
}

async function handleResourcesList() {
  const data = await apiRequest('GET', '/mcp/resources');
  return {
    resources: data.resources || []
  };
}

async function handleResourcesRead(params) {
  const uri = params.uri;
  const encodedUri = encodeURIComponent(uri);
  const data = await apiRequest('GET', `/mcp/resources/${encodedUri}`);

  return {
    contents: [{
      uri: uri,
      mimeType: data.mimeType || 'text/plain',
      text: data.content || data.text
    }]
  };
}

async function handleToolsList() {
  // Return available tools based on API capabilities
  return {
    tools: [
      {
        name: 'search_fulltext',
        description: 'Search wiki content using full-text search',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search query' },
            limit: { type: 'number', description: 'Maximum results', default: 10 }
          },
          required: ['query']
        }
      },
      {
        name: 'search_semantic',
        description: 'Search wiki content using semantic/vector search',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search query' },
            limit: { type: 'number', description: 'Maximum results', default: 10 },
            threshold: { type: 'number', description: 'Similarity threshold', default: 0.7 }
          },
          required: ['query']
        }
      },
      {
        name: 'get_page_content',
        description: 'Get full content of a wiki page by ID',
        inputSchema: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'Page ID' }
          },
          required: ['id']
        }
      },
      {
        name: 'get_wiki_structure',
        description: 'Get the wiki navigation structure and page hierarchy',
        inputSchema: {
          type: 'object',
          properties: {}
        }
      }
    ]
  };
}

async function handleToolsCall(params) {
  const { name, arguments: args } = params;

  let result;

  switch (name) {
    case 'search_fulltext':
      result = await apiRequest('POST', '/mcp/search/fulltext', {
        query: args.query,
        limit: args.limit || 10
      });
      break;

    case 'search_semantic':
      result = await apiRequest('POST', '/mcp/search/semantic', {
        query: args.query,
        limit: args.limit || 10,
        threshold: args.threshold || 0.7
      });
      break;

    case 'get_page_content':
      result = await apiRequest('GET', `/mcp/pages/${args.id}/content`);
      break;

    case 'get_wiki_structure':
      result = await apiRequest('GET', '/mcp/structure');
      break;

    default:
      throw new Error(`Unknown tool: ${name}`);
  }

  return {
    content: [{
      type: 'text',
      text: JSON.stringify(result, null, 2)
    }]
  };
}

// Main message handler
async function handleMessage(message) {
  try {
    const { jsonrpc, id, method, params } = JSON.parse(message);

    if (jsonrpc !== '2.0') {
      console.log(jsonRpcError(id, -32600, 'Invalid JSON-RPC version'));
      return;
    }

    let result;

    switch (method) {
      case 'initialize':
        result = await handleInitialize(params);
        break;

      case 'resources/list':
        result = await handleResourcesList();
        break;

      case 'resources/read':
        result = await handleResourcesRead(params);
        break;

      case 'tools/list':
        result = await handleToolsList();
        break;

      case 'tools/call':
        result = await handleToolsCall(params);
        break;

      case 'ping':
        result = {};
        break;

      default:
        console.log(jsonRpcError(id, -32601, `Method not found: ${method}`));
        return;
    }

    console.log(jsonRpcResponse(id, result));

  } catch (error) {
    try {
      const parsed = JSON.parse(message);
      console.log(jsonRpcError(parsed.id || null, -32603, error.message));
    } catch (parseError) {
      console.log(jsonRpcError(null, -32700, 'Parse error'));
    }
  }
}

// Start stdio interface
const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

rl.on('line', (line) => {
  if (line.trim()) {
    handleMessage(line);
  }
});

rl.on('close', () => {
  process.exit(0);
});

// Handle process termination
process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));
