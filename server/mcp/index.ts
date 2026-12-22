// Sobrescribe el handler por defecto (/mcp) para exigir un Bearer token.
// - Sin login: solo la clave fija MCP_API_KEY (las acciones quedan a nombre de "Agente MCP").
// - Con login: tokens de OAuth o claves personales (a nombre de su dueño) y, si está
//   configurada, también la clave fija como cuenta de servicio. Sin token válido responde 401
//   con WWW-Authenticate, que lleva al cliente a los metadatos OAuth (RFC 9728).

/** La clave de desarrollo no vale en producción. */
const staticKey = () => {
  const { mcpApiKey } = useRuntimeConfig()
  return mcpApiKey && (import.meta.dev || mcpApiKey !== 'dev-secret-key') ? mcpApiKey : null
}

const bearerToken = (header: string | undefined) => (header?.startsWith('Bearer ') ? header.slice(7).trim() : '')

export default defineMcpHandler({
  middleware: async (event) => {
    // Demo pública: sin MCP (cualquiera podría escribir con la clave)
    if (isDemoMode()) throw createError({ statusCode: 404, statusMessage: 'Not Found' })

    const token = bearerToken(getHeader(event, 'authorization'))
    const key = staticKey()

    if (!isAuthEnabled()) {
      if (!key) throw createError({ statusCode: 500, statusMessage: 'MCP_API_KEY no configurada para producción' })
      if (!safeEqual(token, key)) throw createError({ statusCode: 401, statusMessage: 'Unauthorized MCP client' })
      return
    }

    if (token && key && safeEqual(token, key)) return
    const user = token ? await resolveBearer(token, MCP_SCOPE) : null
    if (user) {
      event.context.mcpUser = user
      return
    }

    const metadata = `${getPublicOrigin(event)}/.well-known/oauth-protected-resource`
    setResponseHeader(
      event,
      'WWW-Authenticate',
      token
        ? `Bearer error="invalid_token", error_description="Token inválido o vencido", resource_metadata="${metadata}"`
        : `Bearer resource_metadata="${metadata}"`,
    )
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized MCP client' })
  },
})
