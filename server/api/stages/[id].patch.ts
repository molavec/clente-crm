export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const body = await readBodyAs(event, stageUpdateSchema)
  return updateStage(id, body)
})
