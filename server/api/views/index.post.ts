export default defineEventHandler(async (event) => {
  const input = await readBodyAs(event, viewCreateSchema)
  const user = await getCurrentUser()
  setResponseStatus(event, 201)
  return createView(user.id, input)
})
