import { ATTACHMENT_TYPES, type AttachmentExtension } from '../../shared/utils/attachments'

/** Tope por archivo en bytes (UPLOAD_MAX_MB, 10 MB por defecto). */
export const maxAttachmentBytes = () => (Number(process.env.UPLOAD_MAX_MB) || 10) * 1024 * 1024

/** Con subida a través del servidor, Vercel rechaza cuerpos de más de 4,5 MB. */
export const maxServerUploadBytes = () => Math.min(maxAttachmentBytes(), process.env.VERCEL ? 4 * 1024 * 1024 : Infinity)

/** Nombre de archivo que genera este servidor: uuid + extensión permitida. */
export const ATTACHMENT_FILENAME = new RegExp(
  `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(${Object.keys(ATTACHMENT_TYPES).join('|')})$`,
)

/**
 * ¿El contenido corresponde a la extensión declarada? Se mira el contenido (no el MIME del
 * navegador): firmas para imágenes, PDF y Office (zip); el texto plano no debe tener bytes nulos.
 */
export function matchesType(head: Buffer, extension: AttachmentExtension): boolean {
  const starts = (hex: string, offset = 0) => head.subarray(offset, offset + hex.length / 2).toString('hex') === hex
  switch (extension) {
    case 'png': return starts('89504e470d0a1a0a')
    case 'jpg': return starts('ffd8ff')
    case 'gif': return starts('474946383761') || starts('474946383961')
    case 'webp': return starts('52494646') && starts('57454250', 8)
    case 'pdf': return starts('255044462d')
    case 'docx':
    case 'xlsx':
    case 'pptx': return starts('504b0304')
    case 'txt':
    case 'csv': return !head.includes(0)
  }
}
