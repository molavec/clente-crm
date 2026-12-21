import { sendRedirect, sendStream } from 'h3'

// Descarga de un adjunto: redirige a una URL prefirmada del bucket o entrega el archivo del disco.
export default defineEventHandler(async (event) => {
  const { id } = routeParamsAs(event, idParamSchema)
  const result = await openAttachment(id)
  if (result.redirect) return sendRedirect(event, result.redirect, 302)

  const { file, row, inline } = result
  if (!file) throw createError({ statusCode: 500 })
  setHeader(event, 'Content-Type', row.mimeType)
  setHeader(event, 'Content-Length', file.size)
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  setHeader(
    event,
    'Content-Disposition',
    `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(row.originalName)}`,
  )
  return sendStream(event, file.stream)
})
