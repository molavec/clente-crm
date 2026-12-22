// Edita el texto de una nota (de un deal, contacto o empresa). Queda anotado quién la editó.
export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const { content } = await readBodyAs(event, updateNoteSchema)
  const editor = await getCurrentUser(event)
  return updateNote(id, content, editor.id)
})
