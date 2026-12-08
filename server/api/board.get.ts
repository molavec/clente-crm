/** Tablero: etapas con sus deals; ?pipelineId=<id> filtra por pipeline (sin él, todos). */
export default defineEventHandler((event) => {
  const { pipelineId } = queryAs(event, pipelineQuerySchema)
  return getBoardData(pipelineId)
})
