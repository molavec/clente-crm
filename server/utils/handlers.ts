import type { H3Event } from 'h3'

// Fábricas de handlers para rutas que solo cambian en el recurso.

/** DELETE /api/<recurso>/[id]: borra y responde 204 sin cuerpo. */
export const defineDeleteHandler = (remove: (id: string, event: H3Event) => Promise<unknown>) =>
  defineEventHandler(async (event) => {
    const { id } = routeParamsAs(event, idParamSchema)
    await remove(id, event)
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
    const { content, attachmentIds } = await readBodyAs(event, createNoteWithAttachmentsSchema)
    const author = await getCurrentUser(event)
    setResponseStatus(event, 201)
    return createNote({ type, id }, content, author.id, attachmentIds)
  })
