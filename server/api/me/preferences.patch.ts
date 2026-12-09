/** Cambio parcial de las preferencias del usuario actual. */
export default defineEventHandler(async (event) => {
  const patch = await readBodyAs(event, userPreferencesPatchSchema)
  const user = await getCurrentUser(event)
  return updateUserPreferences(patch, user.id)
})
