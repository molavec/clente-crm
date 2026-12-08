/** Reordena las etapas abiertas; las de cierre quedan al final. */
export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const { stageIds } = await readBodyAs(event, stageOrderSchema)
  return reorderStages(id, stageIds)
})
