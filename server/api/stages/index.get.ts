/** Etapas en orden; ?pipelineId=<id> filtra por pipeline. */
export default defineEventHandler((event) => {
  const { pipelineId } = queryAs(event, pipelineQuerySchema)
  return listStages(pipelineId)
})
