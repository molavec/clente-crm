/** Qué ofrece la pantalla de login (Google, registro). Público. */
export default defineEventHandler(() => {
  assertLoginEnabled()
  return getAuthOptions()
})
