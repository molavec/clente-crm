/** Aprobar o rechazar el acceso: devuelve a dónde vuelve el navegador (con el código o con el rechazo). */
export default defineEventHandler(async (event) => {
  assertLoginEnabled()
  const input = await readBodyAs(event, oauthDecisionSchema)
  const user = await getCurrentUser(event)
  const redirectUrl = await withReadableErrors(() => decideAuthorization(event, user.id, input))
  return { redirectUrl }
})
