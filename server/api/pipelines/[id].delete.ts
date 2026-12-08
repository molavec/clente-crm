export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  await deletePipeline(id)
  setResponseStatus(event, 204)
  return null
})
