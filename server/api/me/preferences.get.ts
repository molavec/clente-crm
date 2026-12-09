/** Preferencias del usuario actual (completas, con valores por defecto). */
export default defineEventHandler(async () => {
  const user = await getCurrentUser()
  return getUserPreferences(user.id)
})
