/** Metadatos del recurso protegido, el MCP (RFC 9728). Solo con login activo: sin él, /mcp usa la clave fija. */
export default defineEventHandler((event) => {
  assertLoginEnabled()
  return getProtectedResourceMetadata(event)
})
