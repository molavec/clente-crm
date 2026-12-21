import type { Readable } from 'node:stream'
import type { PresignedPost } from '@aws-sdk/s3-presigned-post'

/** A stored file's bytes, ready to stream. */
export interface StoredFile {
  stream: Readable
  size: number
}

/** What every backend can do. `filename` is always one this server generated. */
export interface StorageDriver {
  store(filename: string, data: Buffer, contentType: string): Promise<void>
  /** Null when the file is not there. */
  load(filename: string): Promise<StoredFile | null>
  /** Deleting a file that is not there is not an error. */
  remove(filename: string): Promise<void>
}

/** A backend the browser can talk to directly, with short-lived signed URLs. */
export interface DirectStorageDriver extends StorageDriver {
  /**
   * A presigned POST form. Unlike a presigned PUT, the store itself rejects a body outside
   * `content-length-range` or with another Content-Type, so the size limit is enforced there.
   */
  presignUpload(filename: string, contentType: string, maxBytes: number): Promise<PresignedPost>
  /** A URL the browser can read the file from, without going through this server. */
  presignDownload(filename: string, contentType: string, attachment: boolean, downloadName: string): Promise<string>
}
