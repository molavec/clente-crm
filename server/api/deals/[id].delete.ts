export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  await deleteDeal(id)
  setResponseStatus(event, 204)
  return null
})
