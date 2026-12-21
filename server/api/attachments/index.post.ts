// Subida por el servidor (almacenamiento en disco): multipart con `file` y, opcional, `noteId`.
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)

  // Se revisa antes de leer, porque el cuerpo multipart se carga entero en memoria.
  const length = Number(getRequestHeader(event, 'content-length'))
  if (!length) throw createError({ statusCode: 411, statusMessage: 'Falta Content-Length' })
  if (length > maxServerUploadBytes() + 4096) throw createError({ statusCode: 413, statusMessage: 'El archivo es demasiado grande' })

  const parts = await readMultipartFormData(event)
  const file = parts?.find((part) => part.name === 'file')
  if (!file) throw createError({ statusCode: 400, statusMessage: 'Falta el archivo' })
  const noteId = parts?.find((part) => part.name === 'noteId')?.data.toString()
  const parsedNoteId = noteId ? idParamSchema.shape.id.parse(noteId) : null

  setResponseStatus(event, 201)
  return storeAttachment(user.id, {
    name: file.filename ?? '',
    type: file.type ?? '',
    data: file.data,
    noteId: parsedNoteId,
  })
})
