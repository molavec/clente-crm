/** Metadatos del servidor de autorización (RFC 8414). Solo con login activo: sin él, /mcp usa la clave fija. */
export default defineEventHandler((event) => {
  assertLoginEnabled()
  return getAuthorizationServerMetadata(event)
})
