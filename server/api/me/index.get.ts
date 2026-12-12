/** Usuario actual (p. ej. para el filtro "Mis deals" y "Mi cuenta"). */
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)
  return { id: user.id, name: user.name, hasPassword: !!user.passwordHash }
})
