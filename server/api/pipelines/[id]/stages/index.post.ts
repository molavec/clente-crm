/** Agrega una etapa abierta (antes de las de cierre); responde con el pipeline actualizado. */
export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const body = await readBodyAs(event, stageSchema)
  setResponseStatus(event, 201)
  return createStage(id, body)
})
