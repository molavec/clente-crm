// Con login activo, toda la API pide sesión (getCurrentUser responde 401 sin ella).
// Quedan fuera el login mismo y los endpoints OAuth que usan los clientes MCP sin cookie.
// /mcp no pasa por aquí: valida su Bearer en server/mcp/index.ts.

const PUBLIC_API = ['/api/health', '/api/auth/', '/api/_auth/', '/api/oauth/register', '/api/oauth/token']

export default defineEventHandler(async (event) => {
  if (!isAuthEnabled()) return
  const path = event.path.split('?')[0] ?? ''
  if (!path.startsWith('/api/') || PUBLIC_API.some((prefix) => path.startsWith(prefix))) return
  await getCurrentUser(event)
})
