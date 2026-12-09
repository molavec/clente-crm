/** Revoca una conexión propia (OAuth o clave): deja de valer al instante. */
export default defineDeleteHandler(async (id, event) => revokeConnection((await getCurrentUser(event)).id, id))
