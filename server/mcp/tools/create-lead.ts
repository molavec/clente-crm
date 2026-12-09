export default defineMcpTool({
  description: 'Crea un nuevo prospecto (deal, opcionalmente con contacto y empresa) en una etapa del CRM. Obtén stageId del recurso pipeline-stages (cada pipeline con sus etapas; la etapa define el pipeline del deal). Acepta además probabilidad (sin ella, hereda la de la etapa), fecha estimada de cierre, origen y etiquetas. El contacto queda como principal del deal; el responsable es la persona que autorizó la conexión (sin responsable con la clave fija).',
  inputSchema: createDealShape,
  async handler(args) {
    const user = await getMcpUser()
    return jsonResult(await createDeal(args, 'mcp', user.isSystem ? null : user.id))
  },
})
