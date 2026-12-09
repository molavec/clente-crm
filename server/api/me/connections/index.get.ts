/** Conexiones MCP del usuario: autorizaciones OAuth y claves personales vigentes. */
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)
  return listConnections(user.id)
})
