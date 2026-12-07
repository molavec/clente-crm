export default defineMcpTool({
  description: 'Agrega una nota de texto a un deal, contacto o empresa. La nota queda firmada por el usuario "Agente MCP".',
  inputSchema: { ...noteTargetShape, ...createNoteShape },
  async handler({ targetType, targetId, content }) {
    const agent = await getMcpAgentUser()
    const note = await createNote({ type: targetType, id: targetId }, content, agent.id)
    return {
      content: [{ type: 'text', text: JSON.stringify(note, null, 2) }],
    }
  },
})
