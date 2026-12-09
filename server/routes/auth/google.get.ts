// Login con Google (nuxt-auth-utils): la primera visita va a Google y la vuelta trae el perfil.
// Credenciales: NUXT_OAUTH_GOOGLE_CLIENT_ID / _SECRET. URL de vuelta en Google Cloud:
// <origen>/auth/google (o NUXT_OAUTH_GOOGLE_REDIRECT_URL detrás de un proxy).
import type { H3Event } from 'h3'

/** Cookie con la ruta a la que volver tras el login (la deja la pantalla de login). */
const REDIRECT_COOKIE = 'auth_redirect'

const backToLogin = (event: H3Event, message: string) =>
  sendRedirect(event, `/login?error=${encodeURIComponent(message)}`)

export default defineOAuthGoogleEventHandler({
  // nuxt-auth-utils tipa el evento como RequestEvent de 'nuxt/server'; en Nitro es el mismo H3Event
  async onSuccess(requestEvent, { user: profile }) {
    const event = requestEvent as unknown as H3Event
    assertLoginEnabled()
    try {
      const user = await findOrCreateGoogleUser({
        sub: String(profile.sub),
        email: String(profile.email ?? ''),
        name: String(profile.name ?? ''),
        emailVerified: profile.email_verified === true,
      })
      await startSession(event, user)
    } catch (error) {
      return backToLogin(event, (error as { statusMessage?: string }).statusMessage ?? 'No se pudo entrar con Google.')
    }
    const redirect = safeRedirectPath(getCookie(event, REDIRECT_COOKIE))
    deleteCookie(event, REDIRECT_COOKIE)
    return sendRedirect(event, redirect)
  },
  onError(requestEvent) {
    return backToLogin(requestEvent as unknown as H3Event, 'No se pudo entrar con Google.')
  },
})
