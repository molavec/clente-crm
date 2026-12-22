import type { Readable } from 'node:stream'
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { createPresignedPost } from '@aws-sdk/s3-presigned-post'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import type { DirectStorageDriver } from './types'

const UPLOAD_SECONDS = 300
const DOWNLOAD_SECONDS = 120

let client: S3Client | undefined
const s3 = () =>
  (client ??= new S3Client({
    endpoint: process.env.AWS_ENDPOINT_URL_S3,
    region: process.env.AWS_REGION || 'auto',
    // Neon y casi todos los S3 compatibles solo aceptan direccionamiento path-style.
    forcePathStyle: true,
    // Los checksums nuevos del SDK no los entienden todos los S3 compatibles.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  }))

/** Bucket S3 compatible: Neon Object Storage, Cloudflare R2, MinIO... */
export class S3Driver implements DirectStorageDriver {
  private readonly bucket = process.env.S3_BUCKET!

  private target(filename: string) {
    return { Bucket: this.bucket, Key: `attachments/${filename}` }
  }

  async store(filename: string, data: Buffer, contentType: string) {
    await s3().send(new PutObjectCommand({ ...this.target(filename), Body: data, ContentType: contentType }))
  }

  async load(filename: string) {
    try {
      const object = await s3().send(new GetObjectCommand(this.target(filename)))
      if (!object.Body) return null
      return { stream: object.Body as Readable, size: object.ContentLength ?? 0 }
    } catch (error) {
      if ((error as { name?: string }).name === 'NoSuchKey') return null
      throw error
    }
  }

  async remove(filename: string) {
    await s3().send(new DeleteObjectCommand(this.target(filename)))
  }

  presignUpload(filename: string, contentType: string, maxBytes: number) {
    return createPresignedPost(s3(), {
      ...this.target(filename),
      Expires: UPLOAD_SECONDS,
      Fields: { 'Content-Type': contentType },
      Conditions: [
        ['content-length-range', 1, maxBytes],
        ['eq', '$Content-Type', contentType],
      ],
    })
  }

  presignDownload(filename: string, contentType: string, attachment: boolean, downloadName: string) {
    return getSignedUrl(
      s3(),
      new GetObjectCommand({
        ...this.target(filename),
        ResponseContentType: contentType,
        ResponseContentDisposition: `${attachment ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(downloadName)}`,
      }),
      { expiresIn: DOWNLOAD_SECONDS },
    )
  }
}
