import { ApiError } from '@/api/client'
import {
  completeMediaUpload,
  presignMediaUpload,
  uploadMediaAsset,
  type MediaAsset,
  type MediaConfig,
  type MediaType,
  type MediaUploadMetadata,
} from '@/api/media'

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
}

export function inferMediaContentType(file: File): string {
  if (file.type) return file.type.toLowerCase()
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  return MIME_BY_EXTENSION[extension] ?? 'application/octet-stream'
}

export function mediaTypeFromContentType(contentType: string): MediaType {
  return contentType.startsWith('video/') ? 'video' : 'image'
}

/**
 * Uploads a file using presigned direct-to-S3 uploads when the backend reports
 * direct upload support, otherwise through the multipart backend endpoint
 * (used for local disk development storage).
 */
export async function uploadMediaFile(
  folderId: string,
  file: File,
  metadata: MediaUploadMetadata,
  config: MediaConfig,
): Promise<MediaAsset> {
  if (!config.directUpload) {
    return uploadMediaAsset(folderId, file, metadata)
  }
  const contentType = inferMediaContentType(file)
  const ticket = await presignMediaUpload({
    folderId,
    fileName: file.name,
    contentType,
    sizeBytes: file.size,
    ...metadata,
  })
  let response: Response
  try {
    response = await fetch(ticket.uploadUrl, {
      method: ticket.method,
      headers: ticket.headers,
      body: file,
    })
  } catch {
    throw new ApiError(
      0,
      'UPLOAD_NETWORK_ERROR',
      'Could not upload the file to storage. Check your connection or storage CORS settings and try again.',
    )
  }
  if (!response.ok) {
    throw new ApiError(
      response.status,
      'MEDIA_UPLOAD_FAILED',
      `Could not upload the file to storage (status ${response.status}).`,
    )
  }
  return completeMediaUpload({
    folderId,
    key: ticket.key,
    fileName: file.name,
    ...metadata,
  })
}
