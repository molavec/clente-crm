/** Usuario actual (p. ej. para el filtro "Mis deals"). */
export default defineEventHandler(async () => {
  const user = await getCurrentUser()
  return { id: user.id, name: user.name }
})
