/** Registro con email (solo dominios o emails permitidos): crea la cuenta y abre la sesión. Público. */
export default defineEventHandler(async (event) => {
  assertLoginEnabled()
  const input = await readBodyAs(event, signupSchema)
  const user = await signUpWithPassword(input)
  setResponseStatus(event, 201)
  return startSession(event, user)
})
