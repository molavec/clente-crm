// Login: opciones de la pantalla y acciones (entrar, registrarse, Google, salir).
// Tras entrar o salir se recarga la app completa: así ninguna caché queda con datos del usuario anterior.

/** Cookie que lee server/routes/auth/google.get.ts para volver a la página pedida. */
const GOOGLE_REDIRECT_COOKIE = 'auth_redirect'

/** Qué ofrece la pantalla de login (Google, registro). */
export const useAuthOptions = () =>
  useFetch<AuthOptions>('/api/auth/options', { key: 'auth-options', default: () => ({ google: false, signup: false }) })

export const useAuth = () => {
  const { clear } = useUserSession()
  const googleRedirect = useCookie<string | null>(GOOGLE_REDIRECT_COOKIE, { maxAge: 600, sameSite: 'lax' })

  return {
    login: async (body: { email: string, password: string }, redirect: string) => {
      await $fetch('/api/auth/login', { method: 'POST', body })
      reloadNuxtApp({ path: redirect })
    },
    signup: async (body: { name: string, email: string, password: string }, redirect: string) => {
      await $fetch('/api/auth/signup', { method: 'POST', body })
      reloadNuxtApp({ path: redirect })
    },
    /** Sale a Google; la vuelta abre la sesión y redirige a `redirect`. */
    loginWithGoogle: (redirect: string) => {
      googleRedirect.value = redirect
      return navigateTo('/auth/google', { external: true })
    },
    changePassword: (body: { currentPassword: string, password: string }) =>
      $fetch('/api/me/password', { method: 'PATCH', body }),
    resetPassword: (body: { token: string, password: string }) =>
      $fetch('/api/auth/reset-password', { method: 'POST', body }),
    logout: async () => {
      await clear()
      reloadNuxtApp({ path: '/login' })
    },
  }
}
