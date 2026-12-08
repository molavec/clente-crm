/** Vistas guardadas del usuario actual (las por defecto viven en shared/utils/views.ts). */
export default defineEventHandler(async () => {
  const user = await getCurrentUser()
  return listViews(user.id)
})
