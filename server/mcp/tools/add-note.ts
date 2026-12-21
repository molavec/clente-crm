export default defineMcpTool({
  description: 'Agrega una nota de texto a un deal, contacto o empresa. La nota queda firmada por la persona que autorizó la conexión (o por "Agente MCP" con la clave fija).',
  inputSchema: { ...noteTargetShape, ...createNoteShape },
  async handler({ targetType, targetId, content }) {
    const author = await getMcpUser()
    return jsonResult(await createNote({ type: targetType, id: targetId }, content, author.id, [], 'mcp'))
  },
})
