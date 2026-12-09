/** Cambio parcial de la configuración general: { grupo: { campo: valor } }. */
export default defineEventHandler(async (event) => {
  const patch = await readBodyAs(event, appSettingsPatchSchema)
  const user = await getCurrentUser(event)
  return updateAppSettings(patch, user.id)
})
