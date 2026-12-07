export default defineMcpResource({
  name: 'pipeline-stages',
  title: 'Etapas del pipeline',
  description: 'Etapas del pipeline en orden, con sus UUIDs (stageId) para crear o mover deals',
  uri: 'crm://pipeline/stages',
  metadata: { mimeType: 'application/json' },
  async handler(uri: URL) {
    const stages = await listStages()
    return {
      contents: [{
        uri: uri.href,
        mimeType: 'application/json',
        text: JSON.stringify(stages.map(({ id, name, order }) => ({ id, name, order })), null, 2),
      }],
    }
  },
})
