// Archivos adjuntos de las notas (/api/attachments).

import { ATTACHMENT_ACCEPT, DEFAULT_ATTACHMENT_MAX_MB } from '../../shared/utils/attachments'

type UploadPlan =
  | { mode: 'server' }
  | { mode: 's3', id: string, url: string, fields: Record<string, string> }

export { ATTACHMENT_ACCEPT, DEFAULT_ATTACHMENT_MAX_MB }

/** Ruta de descarga de un adjunto (redirige a una URL firmada de corta duración). */
export const attachmentUrl = (id: string) => `/api/attachments/${id}`

/** Si este despliegue admite subir archivos; si no, por qué (demo o sin almacenamiento configurado). */
export type AttachmentStatus =
  | { enabled: true, maxMb: number }
  | { enabled: false, reason: 'demo' | 'not-configured' }

export const useAttachmentStatus = () =>
  useFetch<AttachmentStatus>('/api/attachments/status', { key: 'attachment-status', default: (): AttachmentStatus => ({ enabled: true, maxMb: DEFAULT_ATTACHMENT_MAX_MB }) })

/** Mensaje para el usuario cuando no se pueden subir archivos. */
export const attachmentsDisabledMessage = (reason: 'demo' | 'not-configured') =>
  reason === 'demo'
    ? 'En la demo no se pueden subir archivos adjuntos.'
    : 'Los archivos adjuntos no están configurados en este servidor.'

/** Acciones sobre adjuntos. */
export const useAttachments = () => {
  /**
   * Sube un archivo y devuelve el adjunto. Con bucket va directo del navegador al
   * almacenamiento (formulario prefirmado), sin pasar por una función con tope de tamaño.
   * Con `noteId` queda ya en esa nota; sin él, se enlaza al crear la nota (`attachmentIds`).
   */
  const upload = async (file: File, noteId?: string): Promise<NoteAttachment> => {
    const plan = await $fetch<UploadPlan>('/api/attachments/presign', {
      method: 'POST',
      body: { name: file.name, type: file.type, size: file.size, noteId },
    })

    if (plan.mode === 'server') {
      const body = new FormData()
      body.append('file', file)
      if (noteId) body.append('noteId', noteId)
      return $fetch<NoteAttachment>('/api/attachments', { method: 'POST', body })
    }

    // El archivo debe ser el último campo del formulario.
    const form = new FormData()
    for (const [key, value] of Object.entries(plan.fields)) form.append(key, value)
    form.append('file', file)
    const response = await fetch(plan.url, { method: 'POST', body: form })
    if (!response.ok) throw new Error(`No se pudo subir el archivo (${response.status})`)

    return $fetch<NoteAttachment>('/api/attachments/complete', { method: 'POST', body: { id: plan.id } })
  }

  const remove = (id: string) => $fetch(attachmentUrl(id), { method: 'DELETE' })

  return { upload, remove }
}
