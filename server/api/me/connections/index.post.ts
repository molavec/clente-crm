/** Crea una clave API personal; la respuesta trae el token completo (única vez que se ve). */
export default defineEventHandler(async (event) => {
  const { name, scopes } = await readBodyAs(event, apiKeyCreateSchema)
  const user = await getCurrentUser(event)
  setResponseStatus(event, 201)
  return createApiKey(user.id, name, scopes)
})
