/** Registro dinámico de clientes MCP (RFC 7591). Público: el cliente aún no tiene credenciales. */
export default defineEventHandler(async (event) => {
  assertLoginEnabled()
  const parsed = oauthRegisterSchema.safeParse(await readBody(event).catch(() => null))
  if (!parsed.success) {
    setResponseStatus(event, 400)
    const issue = parsed.error.issues[0]
    const invalidUri = issue?.path[0] === 'redirect_uris'
    return { error: invalidUri ? 'invalid_redirect_uri' : 'invalid_client_metadata', error_description: issue?.message ?? 'Datos inválidos' }
  }
  setResponseStatus(event, 201)
  return registerClient(parsed.data)
})
