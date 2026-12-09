/** Preferencias del usuario actual (completas, con valores por defecto). */
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)
  return getUserPreferences(user.id)
})
