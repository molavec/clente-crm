import { DiskDriver } from './disk'
import { S3Driver } from './s3'
import type { DirectStorageDriver, StorageDriver } from './types'

/**
 * Los archivos van a un bucket S3 compatible si están AWS_ENDPOINT_URL_S3 y S3_BUCKET, y al
 * disco local (UPLOAD_DIR) si no. El entorno se lee en cada llamada, así que el driver es barato.
 */
const hasBucket = () => !!(process.env.AWS_ENDPOINT_URL_S3 && process.env.S3_BUCKET)

/** Backend de este despliegue. */
export const storage = (): StorageDriver => (hasBucket() ? new S3Driver() : new DiskDriver())

/** Backend al que el navegador puede hablar directo; null con disco. */
export const directStorage = (): DirectStorageDriver | null => (hasBucket() ? new S3Driver() : null)

/** Tamaño y primeros bytes de un archivo guardado, o null si no está. */
export async function inspectFile(filename: string, bytes = 16) {
  const file = await storage().load(filename)
  if (!file) return null
  const chunks: Buffer[] = []
  let length = 0
  const stream = file.stream as AsyncIterable<Uint8Array> & { destroy?: () => void }
  for await (const chunk of stream) {
    chunks.push(Buffer.from(chunk))
    length += chunk.length
    if (length >= bytes) break
  }
  stream.destroy?.()
  return { size: file.size, head: Buffer.concat(chunks).subarray(0, bytes) }
}
