import { createReadStream } from 'node:fs'
import { mkdir, stat, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { StorageDriver } from './types'

/** Archivos en UPLOAD_DIR de esta máquina: desarrollo local, un VPS o un volumen Docker. */
export class DiskDriver implements StorageDriver {
  private readonly directory = process.env.UPLOAD_DIR || './data/uploads'

  async store(filename: string, data: Buffer) {
    // El disco de una función de Vercel no sobrevive a la función: se perdería el archivo.
    if (process.env.VERCEL) {
      throw createError({ statusCode: 503, statusMessage: 'El almacenamiento de archivos no está configurado' })
    }
    await mkdir(this.directory, { recursive: true })
    await writeFile(join(this.directory, filename), data, { flag: 'wx' })
  }

  async load(filename: string) {
    const path = join(this.directory, filename)
    const info = await stat(path).catch(() => null)
    return info?.isFile() ? { stream: createReadStream(path), size: info.size } : null
  }

  async remove(filename: string) {
    await unlink(join(this.directory, filename)).catch(() => undefined)
  }
}
