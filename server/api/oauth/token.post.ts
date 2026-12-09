/**
 * Endpoint de tokens: canje del código (con PKCE) y renovación con refresh token.
 * Acepta formulario o JSON, y las credenciales del cliente por Basic o en el cuerpo.
 */

/** Credenciales por HTTP Basic (client_secret_basic): id y secreto codificados como URL. */
const basicCredentials = (header: string | undefined) => {
  if (!header?.startsWith('Basic ')) return null
  const [id, secret] = Buffer.from(header.slice(6), 'base64').toString('utf8').split(':')
  return id ? { id: decodeURIComponent(id), secret: decodeURIComponent(secret ?? '') } : null
}

export default defineEventHandler(async (event) => {
  assertLoginEnabled()
  setResponseHeaders(event, { 'Cache-Control': 'no-store', 'Pragma': 'no-cache' })

  return withOAuthErrors(event, async () => {
    const parsed = oauthTokenSchema.safeParse(await readBody(event).catch(() => null))
    if (!parsed.success) throw new OAuthError(400, 'invalid_request', 'Falta grant_type o el cuerpo no es válido.')
    const basic = basicCredentials(getHeader(event, 'authorization'))
    const input = { ...parsed.data, client_id: basic?.id ?? parsed.data.client_id }
    const secret = basic?.secret ?? parsed.data.client_secret

    switch (input.grant_type) {
      case 'authorization_code': return exchangeAuthorizationCode(event, input, secret)
      case 'refresh_token': return refreshAccessToken(input, secret)
      default: throw new OAuthError(400, 'unsupported_grant_type', `grant_type no admitido: ${input.grant_type}`)
    }
  })
})
