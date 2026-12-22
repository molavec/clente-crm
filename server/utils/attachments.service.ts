import { randomUUID } from 'node:crypto'
import { and, asc, count, eq, inArray, isNull, lt, or } from 'drizzle-orm'
import { noteAttachments, notes } from '../database/schema'
import {
  ATTACHMENT_TYPES,
  INLINE_EXTENSIONS,
  MAX_ATTACHMENTS_PER_NOTE,
  declaredExtension,
  type AttachmentExtension,
} from '../../shared/utils/attachments'
import type { NoteAttachment } from '../../shared/types/crm'
import { matchesType, maxAttachmentBytes, maxServerUploadBytes } from './file-type'
import { directStorage, inspectFile, storage, storageConfigured } from './storage'

/**
 * Vida de un adjunto. Con bucket, el navegador sube el archivo directo:
 *   startAttachmentUpload → (el navegador hace POST al bucket) → finishAttachmentUpload.
 * Con disco, el archivo pasa por el servidor (storeAttachment) y la fila nace `ready`.
 * Una fila es `pending` desde que se pide la subida hasta que se comprueba el archivo; un
 * adjunto `ready` sin nota (se subió al redactarla y no se guardó, o la nota se borró) se
 * limpia pasadas ABANDONED_HOURS horas, al iniciar la siguiente subida.
 */

const ABANDONED_HOURS = 24

export type AttachmentPlan =
  | { mode: 'server' }
  | { mode: 's3', id: string, url: string, fields: Record<string, string> }

const toAttachment = (row: typeof noteAttachments.$inferSelect): NoteAttachment => ({
  id: row.id,
  name: row.originalName,
  mimeType: row.mimeType,
  size: row.size,
  createdAt: row.createdAt.toISOString(),
})

const extensionOf = (filename: string) => filename.split('.').pop() as AttachmentExtension

/** Borra el archivo y después su fila: si falla, la fila queda para reintentar. */
async function discard(id: string, filename: string) {
  await storage().remove(filename)
  await useDb().delete(noteAttachments).where(eq(noteAttachments.id, id))
}

/** Adjuntos pendientes viejos y adjuntos listos sin nota, con sus archivos. Devuelve cuántos. */
export async function sweepAbandonedAttachments(now = new Date()) {
  const before = new Date(now.getTime() - ABANDONED_HOURS * 3_600_000)
  const stale = await useDb()
    .select({ id: noteAttachments.id, filename: noteAttachments.filename })
    .from(noteAttachments)
    .where(and(lt(noteAttachments.createdAt, before), or(eq(noteAttachments.status, 'pending'), isNull(noteAttachments.noteId))))
  for (const { id, filename } of stale) await discard(id, filename)
  return stale.length
}

export type AttachmentStatus =
  | { enabled: true, maxMb: number }
  | { enabled: false, reason: 'demo' | 'not-configured' }

/** ¿Se pueden subir archivos en este despliegue? La interfaz lo consulta para avisar al usuario. */
export const attachmentStatus = (): AttachmentStatus => {
  if (isDemoMode()) return { enabled: false, reason: 'demo' }
  if (!storageConfigured()) return { enabled: false, reason: 'not-configured' }
  return { enabled: true, maxMb: Math.round(maxAttachmentBytes() / 1024 / 1024) }
}

async function assertCanAttach(noteId: string | null | undefined) {
  const status = attachmentStatus()
  if (!status.enabled) {
    throw createError({
      statusCode: status.reason === 'demo' ? 403 : 503,
      statusMessage: status.reason === 'demo'
        ? 'La demo no permite subir archivos'
        : 'Los archivos adjuntos no están configurados en este servidor',
    })
  }
  if (!noteId) return
  const [note] = await useDb().select({ id: notes.id }).from(notes).where(eq(notes.id, noteId))
  if (!note) throw createError({ statusCode: 404, statusMessage: `No existe la nota: ${noteId}` })
  const [{ total } = { total: 0 }] = await useDb()
    .select({ total: count() })
    .from(noteAttachments)
    .where(eq(noteAttachments.noteId, noteId))
  if (total >= MAX_ATTACHMENTS_PER_NOTE) {
    throw createError({ statusCode: 409, statusMessage: `Una nota admite hasta ${MAX_ATTACHMENTS_PER_NOTE} archivos` })
  }
}

const insertAttachment = async (
  values: Pick<typeof noteAttachments.$inferInsert, 'filename' | 'originalName' | 'mimeType' | 'size' | 'status' | 'uploadedBy' | 'noteId'>,
) => {
  const [row] = await useDb().insert(noteAttachments).values(values).returning()
  return row!
}

const newFilename = (extension: AttachmentExtension) => `${randomUUID()}.${extension}`

/** Paso 1: dice cómo debe enviar el archivo el navegador. Con bucket, deja antes una fila pending. */
export async function startAttachmentUpload(
  userId: string,
  file: { name: string, type: string, size: number, noteId?: string | null },
): Promise<AttachmentPlan> {
  await assertCanAttach(file.noteId)
  const bucket = directStorage()
  if (file.size > (bucket ? maxAttachmentBytes() : maxServerUploadBytes())) {
    throw createError({ statusCode: 413, statusMessage: 'El archivo es demasiado grande' })
  }
  if (!bucket) return { mode: 'server' }

  const extension = declaredExtension(file.name, file.type)
  if (!extension) throw createError({ statusCode: 415, statusMessage: 'Tipo de archivo no permitido' })

  await sweepAbandonedAttachments().catch(() => undefined)
  const filename = newFilename(extension)
  const contentType = ATTACHMENT_TYPES[extension]
  const row = await insertAttachment({
    filename,
    originalName: (file.name || filename).slice(0, 200),
    mimeType: contentType,
    size: file.size,
    status: 'pending',
    uploadedBy: userId,
    noteId: file.noteId ?? null,
  })
  const { url, fields } = await bucket.presignUpload(filename, contentType, maxAttachmentBytes())
  return { mode: 's3', id: row.id, url, fields }
}

/**
 * Paso 3: el archivo ya está en el bucket. Se comprueba de verdad (tamaño y contenido, no lo
 * que dijo el navegador) y se confirma; si no es aceptable, se borran archivo y fila.
 */
export async function finishAttachmentUpload(userId: string, id: string) {
  if (!directStorage()) throw createError({ statusCode: 404, statusMessage: 'No encontrado' })
  const [row] = await useDb()
    .select()
    .from(noteAttachments)
    .where(and(eq(noteAttachments.id, id), eq(noteAttachments.uploadedBy, userId), eq(noteAttachments.status, 'pending')))
  if (!row) throw createError({ statusCode: 404, statusMessage: 'No hay una subida pendiente con ese id' })

  const reject = async (statusCode: number, statusMessage: string) => {
    await discard(row.id, row.filename)
    return createError({ statusCode, statusMessage })
  }
  const file = await inspectFile(row.filename)
  if (!file) throw createError({ statusCode: 404, statusMessage: 'El archivo no llegó al almacenamiento' })
  if (file.size > maxAttachmentBytes()) throw await reject(413, 'El archivo es demasiado grande')
  if (!matchesType(file.head, extensionOf(row.filename))) throw await reject(415, 'El contenido no corresponde al tipo de archivo')

  const [ready] = await useDb()
    .update(noteAttachments)
    .set({ status: 'ready', size: file.size })
    .where(eq(noteAttachments.id, row.id))
    .returning()
  return toAttachment(ready!)
}

/** Almacenamiento en disco: el archivo llegó por el servidor. Se comprueba, se guarda y queda `ready`. */
export async function storeAttachment(
  userId: string,
  file: { name: string, type: string, data: Buffer, noteId?: string | null },
) {
  await assertCanAttach(file.noteId)
  if (file.data.length > maxServerUploadBytes()) {
    throw createError({ statusCode: 413, statusMessage: 'El archivo es demasiado grande' })
  }
  const extension = declaredExtension(file.name, file.type)
  if (!extension || !matchesType(file.data.subarray(0, 16), extension)) {
    throw createError({ statusCode: 415, statusMessage: 'Tipo de archivo no permitido' })
  }
  await sweepAbandonedAttachments().catch(() => undefined)
  const filename = newFilename(extension)
  await storage().store(filename, file.data, ATTACHMENT_TYPES[extension])
  const row = await insertAttachment({
    filename,
    originalName: (file.name || filename).slice(0, 200),
    mimeType: ATTACHMENT_TYPES[extension],
    size: file.data.length,
    status: 'ready',
    uploadedBy: userId,
    noteId: file.noteId ?? null,
  })
  return toAttachment(row)
}

/** Enlaza a una nota recién creada los adjuntos que el usuario subió mientras la redactaba. */
export async function linkAttachments(db: ReturnType<typeof useDb>, noteId: string, userId: string, ids: string[]) {
  if (!ids.length) return
  if (ids.length > MAX_ATTACHMENTS_PER_NOTE) {
    throw createError({ statusCode: 409, statusMessage: `Una nota admite hasta ${MAX_ATTACHMENTS_PER_NOTE} archivos` })
  }
  const linked = await db
    .update(noteAttachments)
    .set({ noteId })
    .where(and(
      inArray(noteAttachments.id, ids),
      eq(noteAttachments.uploadedBy, userId),
      eq(noteAttachments.status, 'ready'),
      isNull(noteAttachments.noteId),
    ))
    .returning({ id: noteAttachments.id })
  if (linked.length !== new Set(ids).size) {
    throw createError({ statusCode: 400, statusMessage: 'Algún adjunto no existe o ya está en otra nota' })
  }
}

/** Adjuntos listos de varias notas, agrupados por nota. */
export async function attachmentsByNote(noteIds: string[]) {
  const grouped = new Map<string, NoteAttachment[]>()
  if (!noteIds.length) return grouped
  const rows = await useDb()
    .select()
    .from(noteAttachments)
    .where(and(inArray(noteAttachments.noteId, noteIds), eq(noteAttachments.status, 'ready')))
    .orderBy(asc(noteAttachments.createdAt))
  for (const row of rows) {
    const list = grouped.get(row.noteId!) ?? []
    list.push(toAttachment(row))
    grouped.set(row.noteId!, list)
  }
  return grouped
}

/** Destino de la descarga: URL prefirmada (bucket) o el flujo del archivo (disco). */
export async function openAttachment(id: string) {
  const [row] = await useDb()
    .select()
    .from(noteAttachments)
    .where(and(eq(noteAttachments.id, id), eq(noteAttachments.status, 'ready')))
  if (!row) throw createError({ statusCode: 404, statusMessage: `No existe el adjunto: ${id}` })
  // Solo imágenes y PDF se muestran en la página; el resto siempre se descarga.
  const inline = INLINE_EXTENSIONS.includes(extensionOf(row.filename))
  const bucket = directStorage()
  if (bucket) {
    return { redirect: await bucket.presignDownload(row.filename, row.mimeType, !inline, row.originalName), file: null, row, inline }
  }
  const file = await storage().load(row.filename)
  if (!file) throw createError({ statusCode: 404, statusMessage: 'El archivo ya no está en el almacenamiento' })
  return { redirect: null, file, row, inline }
}

export async function deleteAttachment(id: string) {
  const [row] = await useDb().select().from(noteAttachments).where(eq(noteAttachments.id, id))
  if (!row) throw createError({ statusCode: 404, statusMessage: `No existe el adjunto: ${id}` })
  await discard(row.id, row.filename)
}
