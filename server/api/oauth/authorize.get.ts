/** Revisa una solicitud de autorización para la pantalla de consentimiento (con sesión). */
export default defineEventHandler(async (event) => {
  assertLoginEnabled()
  const query = queryAs(event, oauthAuthorizeQuerySchema)
  const client = await withReadableErrors(() => validateAuthorizeRequest(event, query))
  return { clientName: client.clientName, redirectUri: query.redirect_uri }
})
