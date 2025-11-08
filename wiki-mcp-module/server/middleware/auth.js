/**
 * Authentication Middleware
 *
 * Handles authentication for MCP endpoints
 * Supports multiple auth methods: API keys, disabled (dev mode)
 */

/**
 * Authentication middleware
 * Validates requests based on configured auth type
 */
export function authMiddleware(req, res, next) {
  const authType = process.env.MCP_AUTH_TYPE || 'api_key';

  // Skip auth if disabled (development only)
  if (authType === 'none' || authType === 'disabled') {
    return next();
  }

  // API Key authentication
  if (authType === 'api_key') {
    const apiKey = req.headers['x-api-key'] || req.headers['authorization']?.replace('Bearer ', '');

    if (!apiKey) {
      return res.status(401).json({
        error: {
          message: 'API key required',
          code: 'UNAUTHORIZED'
        }
      });
    }

    // Get allowed API keys from environment
    const allowedKeys = (process.env.MCP_API_KEYS || '').split(',').map(k => k.trim()).filter(Boolean);

    // If no keys configured, warn and allow (dev mode)
    if (allowedKeys.length === 0) {
      console.warn('Warning: No API keys configured, allowing all requests');
      return next();
    }

    // Validate API key
    if (!allowedKeys.includes(apiKey)) {
      return res.status(401).json({
        error: {
          message: 'Invalid API key',
          code: 'UNAUTHORIZED'
        }
      });
    }

    // API key valid
    return next();
  }

  // OAuth or other auth types (not implemented yet)
  if (authType === 'oauth' || authType === 'wiki_auth') {
    return res.status(501).json({
      error: {
        message: `Auth type '${authType}' not yet implemented`,
        code: 'NOT_IMPLEMENTED'
      }
    });
  }

  // Unknown auth type
  return res.status(500).json({
    error: {
      message: `Unknown auth type: ${authType}`,
      code: 'CONFIGURATION_ERROR'
    }
  });
}
