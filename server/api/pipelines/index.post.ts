/** Crea un pipeline con las etapas por defecto. */
export default defineEventHandler(async (event) => {
  const { name } = await readBodyAs(event, createPipelineSchema)
  setResponseStatus(event, 201)
  return createPipeline(name)
})
