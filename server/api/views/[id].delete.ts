/** Solo el dueño borra sus vistas. */
export default defineDeleteHandler(async (id, event) => deleteView((await getCurrentUser(event)).id, id))
