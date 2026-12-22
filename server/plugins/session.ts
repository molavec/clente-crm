// La app consulta la sesión al cargar (GET /api/_auth/session): si ya no vale (cuenta
// desactivada o contraseña cambiada) se cierra ahí y la navegación lleva a /login.
export default defineNitroPlugin(() => {
  sessionHooks.hook('fetch', async (session, event) => {
    if (!isAuthEnabled() || !session.user || await findSessionUser(session)) return
    await clearUserSession(event)
    delete session.user
  })
})
