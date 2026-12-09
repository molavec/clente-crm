export default defineEventHandler(async (event) => {
  const input = await readBodyAs(event, viewCreateSchema)
  const user = await getCurrentUser(event)
  setResponseStatus(event, 201)
  return createView(user.id, input)
})
