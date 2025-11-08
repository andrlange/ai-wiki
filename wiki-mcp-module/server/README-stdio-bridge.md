# MCP stdio Bridge

This bridge allows MCP clients (like Claude Code) to communicate with the ai-wiki HTTP API server using the standard MCP JSON-RPC 2.0 protocol over stdio.

## How It Works

1. The bridge receives JSON-RPC messages via stdin
2. Translates them to HTTP REST API calls to the MCP server
3. Returns JSON-RPC responses via stdout

## Usage

### Standalone

```bash
echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' | node mcp-stdio-bridge.js
```

### With Claude Code

Configure in `.mcp.json`:

```json
{
  "mcpServers": {
    "ai-wiki": {
      "command": "node",
      "args": ["wiki-mcp-module/server/mcp-stdio-bridge.js"],
      "env": {
        "MCP_API_URL": "http://localhost:3001",
        "MCP_API_KEY": ""
      }
    }
  }
}
```

### With NPM

```bash
npm run mcp-bridge
```

## Environment Variables

- `MCP_API_URL` - Base URL of the HTTP MCP server (default: `http://localhost:3001`)
- `MCP_API_KEY` - Optional API key for authentication

## Supported Methods

- `initialize` - Initialize MCP session
- `resources/list` - List available wiki resources
- `resources/read` - Read a specific resource
- `tools/list` - List available tools
- `tools/call` - Call a tool

## Requirements

- Node.js 18+
- Running MCP HTTP server at the configured URL
