export default defineMcpTool({
  description: 'Agrega una nota de texto a un deal, contacto o empresa. La nota queda firmada por el usuario "Agente MCP".',
  inputSchema: { ...noteTargetShape, ...createNoteShape },
  async handler({ targetType, targetId, content }) {
    const agent = await getMcpAgentUser()
    return jsonResult(await createNote({ type: targetType, id: targetId }, content, agent.id))
  },
})
