// Con login activo, toda la API pide sesión (getCurrentUser responde 401 sin ella).
// Queda fuera el login mismo (y las rutas de sesión de nuxt-auth-utils).

const PUBLIC_API = ['/api/auth/', '/api/_auth/']

export default defineEventHandler(async (event) => {
  if (!isAuthEnabled()) return
  const path = event.path.split('?')[0] ?? ''
  if (!path.startsWith('/api/') || PUBLIC_API.some((prefix) => path.startsWith(prefix))) return
  await getCurrentUser(event)
})
