export default defineMcpTool({
  description: 'Lee las notas de un deal, contacto o empresa (más recientes primero). Las de un contacto incluyen las de todos sus deals; las de una empresa son solo las suyas.',
  inputSchema: noteTargetShape,
  async handler({ targetType, targetId }) {
    return jsonResult(await listNotes({ type: targetType, id: targetId }))
  },
})
