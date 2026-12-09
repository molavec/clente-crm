// Fábricas de handlers para rutas que solo cambian en el recurso.

/** DELETE /api/<recurso>/[id]: borra y responde 204 sin cuerpo. */
export const defineDeleteHandler = (remove: (id: string) => Promise<unknown>) =>
  defineEventHandler(async (event) => {
    const { id } = routeParamsAs(event, idParamSchema)
    await remove(id)
    setResponseStatus(event, 204)
    return null
  })

/** GET /api/<recurso>/[id]/notes */
export const defineNoteListHandler = (type: NoteTargetType) =>
  defineEventHandler((event) => {
    const { id } = routeParamsAs(event, idParamSchema)
    return listNotes({ type, id })
  })

/** POST /api/<recurso>/[id]/notes: la nota queda firmada por el usuario actual. */
export const defineNoteCreateHandler = (type: NoteTargetType) =>
  defineEventHandler(async (event) => {
    const { id } = routeParamsAs(event, idParamSchema)
    const { content } = await readBodyAs(event, createNoteSchema)
    const author = await getCurrentUser()
    setResponseStatus(event, 201)
    return createNote({ type, id }, content, author.id)
  })

/** Resultado de una herramienta MCP: el valor como JSON legible. */
export const jsonResult = (value: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }],
})
