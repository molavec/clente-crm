// Con login activo (NUXT_PUBLIC_LOGIN_ENABLED), sin sesión solo se ven el login y el registro.
// La API también lo exige (server/middleware/auth.ts): esto solo evita pintar páginas vacías.

const PUBLIC_PAGES = ['/login', '/signup']
/** Se abre con un enlace, haya o no una sesión iniciada en el navegador. */
const RESET_PAGE = '/reset-password'

export default defineNuxtRouteMiddleware((to) => {
  // Sin login, las pantallas de login no tienen sentido
  if (!useRuntimeConfig().public.login.enabled) return [...PUBLIC_PAGES, RESET_PAGE].includes(to.path) ? navigateTo('/') : undefined
  if (to.path === RESET_PAGE) return
  const { loggedIn } = useUserSession()

  if (PUBLIC_PAGES.includes(to.path)) {
    // Con sesión, el login no tiene sentido: a la página pedida
    if (loggedIn.value) return navigateTo(safeRedirectPath(to.query.redirect))
    return
  }
  if (!loggedIn.value) return navigateTo({ path: '/login', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } })
})
