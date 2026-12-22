/** Pone una contraseña nueva con un enlace de restablecimiento. Público; no abre sesión. */
export default defineEventHandler(async (event) => {
  assertLoginEnabled()
  return resetPassword(await readBodyAs(event, resetPasswordSchema))
})
