/** Cambia mi contraseña. Cierra las demás sesiones; la actual se renueva. */
export default defineEventHandler(async (event) => {
  assertLoginEnabled()
  const user = await getCurrentUser(event)
  await changePassword(user, await readBodyAs(event, changePasswordSchema))
  await startSession(event, user)
  return { ok: true }
})
