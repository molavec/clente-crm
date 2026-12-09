/** Vistas guardadas del usuario actual (las por defecto viven en shared/utils/views.ts). */
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)
  return listViews(user.id)
})
