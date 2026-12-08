export default defineEventHandler((event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  return getPipeline(id)
})
