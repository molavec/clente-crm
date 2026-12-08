export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const user = await getCurrentUser()
  await deleteView(user.id, id)
  setResponseStatus(event, 204)
  return null
})
