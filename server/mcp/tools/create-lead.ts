export default defineMcpTool({
  description: 'Crea un nuevo prospecto (deal, opcionalmente con contacto y empresa) en una etapa del CRM. Obtén stageId del recurso pipeline-stages (cada pipeline con sus etapas; la etapa define el pipeline del deal). Acepta además probabilidad (sin ella, hereda la de la etapa), fecha estimada de cierre, origen y etiquetas. El contacto queda como principal del deal; el deal queda sin responsable.',
  inputSchema: createDealShape,
  async handler(args) {
    return jsonResult(await createDeal(args, 'mcp'))
  },
})
