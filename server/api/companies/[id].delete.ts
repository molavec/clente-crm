export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  await deleteCompany(id)
  setResponseStatus(event, 204)
  return null
})
