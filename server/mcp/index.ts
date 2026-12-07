import { timingSafeEqual } from 'node:crypto'

/** Compara en tiempo constante para no filtrar el token por diferencias de tiempo. */
function safeEqual(a: string, b: string) {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB)
}

// Sobrescribe el handler por defecto (/mcp) para exigir Bearer Token.
export default defineMcpHandler({
  middleware: (event) => {
    const { mcpApiKey } = useRuntimeConfig()

    if (!import.meta.dev && mcpApiKey === 'dev-secret-key') {
      throw createError({ statusCode: 500, statusMessage: 'MCP_API_KEY no configurada para producción' })
    }

    const auth = getHeader(event, 'authorization') ?? ''
    if (!safeEqual(auth, `Bearer ${mcpApiKey}`)) {
      throw createError({ statusCode: 401, statusMessage: 'Unauthorized MCP client' })
    }
  },
})
