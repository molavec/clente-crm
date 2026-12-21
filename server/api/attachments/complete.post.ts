// Paso 3 de una subida directa: el archivo ya está en el bucket; se comprueba y se confirma.
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)
  const { id } = await readBodyAs(event, attachmentCompleteSchema)
  return finishAttachmentUpload(user.id, id)
})
