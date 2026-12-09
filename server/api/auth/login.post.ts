/** Login con email y contraseña: abre la sesión. Público. */
export default defineEventHandler(async (event) => {
  assertLoginEnabled()
  const input = await readBodyAs(event, loginSchema)
  return startSession(event, await loginWithPassword(input))
})
