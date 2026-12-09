/** Usuario actual (p. ej. para el filtro "Mis deals"). */
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)
  return { id: user.id, name: user.name }
})
