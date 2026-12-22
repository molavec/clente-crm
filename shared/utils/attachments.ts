// Tipos de archivo permitidos como adjuntos. Compartido por el servidor (validación) y la UI (selector).

export const ATTACHMENT_TYPES = {
  png: 'image/png',
  jpg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
  csv: 'text/csv',
} as const

export type AttachmentExtension = keyof typeof ATTACHMENT_TYPES

/** Extensiones que el navegador puede mostrar sin riesgo dentro de la página. */
export const INLINE_EXTENSIONS: AttachmentExtension[] = ['png', 'jpg', 'gif', 'webp', 'pdf']

/** Valor del atributo `accept` del selector de archivos. */
export const ATTACHMENT_ACCEPT = Object.keys(ATTACHMENT_TYPES).map((ext) => `.${ext}`).join(',')

/** Tope por defecto en MB; el servidor lo puede cambiar con UPLOAD_MAX_MB. */
export const DEFAULT_ATTACHMENT_MAX_MB = 10

/** Adjuntos máximos por nota. */
export const MAX_ATTACHMENTS_PER_NOTE = 10

/** Extensión que declara el cliente, por su MIME o por el nombre. No es de fiar: se verifica con el contenido. */
export function declaredExtension(name: string, type: string): AttachmentExtension | null {
  const keys = Object.keys(ATTACHMENT_TYPES) as AttachmentExtension[]
  const ext = name.split('.').pop()?.toLowerCase()
  const byName = ext === 'jpeg' ? 'jpg' : ext
  if (byName && byName in ATTACHMENT_TYPES) return byName as AttachmentExtension
  return keys.find((key) => ATTACHMENT_TYPES[key] === type) ?? null
}
