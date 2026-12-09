export default defineMcpResource({
  name: 'settings',
  title: 'Configuración general del CRM',
  description: 'Configuración de la organización: nombre, moneda y locale (para expresar montos), zona horaria, etapas por defecto de los pipelines nuevos y pipeline por defecto',
  uri: 'crm://settings',
  metadata: { mimeType: 'application/json' },
  async handler(uri: URL) {
    const { organization, regional, deals } = await getAppSettings()
    const data = { organization, regional, deals: { defaultPipelineId: deals.defaultPipelineId, defaultStages: deals.defaultStages } }
    return {
      contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(data, null, 2) }],
    }
  },
})
