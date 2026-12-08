export default defineMcpResource({
  name: 'pipeline-stages',
  title: 'Pipelines y sus etapas',
  description: 'Pipelines del CRM en orden, cada uno con sus etapas y sus UUIDs (stageId) para crear o mover deals. outcome indica las etapas de cierre: won (ganado) y lost (perdido)',
  uri: 'crm://pipeline/stages',
  metadata: { mimeType: 'application/json' },
  async handler(uri: URL) {
    const [pipelines, stages] = await Promise.all([listPipelines(), listStages()])
    const data = pipelines.map((p) => ({
      id: p.id,
      name: p.name,
      stages: stages
        .filter((s) => s.pipelineId === p.id)
        .map(({ id, name, order, outcome }) => ({ id, name, order, outcome })),
    }))
    return {
      contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(data, null, 2) }],
    }
  },
})
