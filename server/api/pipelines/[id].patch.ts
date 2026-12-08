export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const body = await readBodyAs(event, pipelineUpdateSchema)
  return updatePipeline(id, body)
})
