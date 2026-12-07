export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  await deleteContact(id)
  setResponseStatus(event, 204)
  return null
})
