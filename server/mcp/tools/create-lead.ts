export default defineMcpTool({
  description: 'Crea un nuevo prospecto (deal, opcionalmente con contacto y empresa) en una etapa del CRM. Obtén stageId del recurso pipeline-stages.',
  inputSchema: createDealShape,
  async handler(args) {
    const deal = await createDeal(args, 'mcp')
    return {
      content: [{ type: 'text', text: JSON.stringify(deal, null, 2) }],
    }
  },
})
