// Con login activo, toda la API pide sesión (getCurrentUser responde 401 sin ella).
// Quedan fuera el login mismo y los endpoints OAuth que usan los clientes MCP sin cookie.
// Un Bearer con alcance "api" también vale (lo resuelve getCurrentUser), salvo en SESSION_ONLY_API (server/utils/api-access.ts).
// /api/demo/reset valida su propio Bearer (CRON_SECRET). /mcp no pasa por aquí: valida su Bearer en server/mcp/index.ts.

const PUBLIC_API = ['/api/health', '/api/auth/', '/api/_auth/', '/api/oauth/register', '/api/oauth/token', '/api/demo/reset', '/api/openapi.json', '/api/docs']

export default defineEventHandler(async (event) => {
  if (!isAuthEnabled()) return
  const path = event.path.split('?')[0] ?? ''
  if (!path.startsWith('/api/') || PUBLIC_API.some((prefix) => path.startsWith(prefix))) return
  await getCurrentUser(event)
})
