export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const { content } = await readValidatedBody(event, createNoteSchema.parse)
  const author = await getCurrentUser()
  setResponseStatus(event, 201)
  return createNote({ type: 'contact', id }, content, author.id)
})
