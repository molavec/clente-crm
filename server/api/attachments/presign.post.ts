// Paso 1 de una subida: cómo debe enviar el archivo el navegador (directo al bucket o por el servidor).
export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event)
  return startAttachmentUpload(user.id, await readBodyAs(event, attachmentPresignSchema))
})
