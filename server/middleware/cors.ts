// CORS para lo que usan los clientes MCP que corren en el navegador: el endpoint /mcp, los
// metadatos OAuth y el registro y canje de tokens. Sin cookies (todo va con Bearer o PKCE).

const CORS_PATHS = ['/mcp', '/.well-known/oauth-', '/api/oauth/register', '/api/oauth/token']

export default defineEventHandler((event) => {
  const path = event.path.split('?')[0] ?? ''
  if (!CORS_PATHS.some((prefix) => path.startsWith(prefix))) return

  setResponseHeaders(event, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID',
    'Access-Control-Expose-Headers': 'WWW-Authenticate, Mcp-Session-Id',
  })
  if (event.method === 'OPTIONS') {
    setResponseStatus(event, 204)
    return ''
  }
})
