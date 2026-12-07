export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const { content } = await readBodyAs(event, createNoteSchema)
  const author = await getCurrentUser()
  setResponseStatus(event, 201)
  return createNote({ type: 'contact', id }, content, author.id)
})
