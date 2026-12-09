/** Solo el dueño borra sus vistas. */
export default defineDeleteHandler(async (id) => deleteView((await getCurrentUser()).id, id))
