import { inferMediaContentType } from './media-upload'

export interface MediaFileInfo {
  width: number | null
  height: number | null
  durationSeconds: number | null
}

const FRIENDLY_RATIOS: Record<string, string> = {
  '16:9': '16:9',
  '9:16': '9:16',
  '1:1': '1:1',
  '4:3': '4:3',
  '3:4': '3:4',
  '3:2': '3:2',
  '2:3': '2:3',
  '4:5': '4:5',
  '5:4': '5:4',
  '21:9': '21:9',
  '9:21': '9:21',
  '8:5': '16:10',
  '5:8': '10:16',
  '2:1': '2:1',
  '1:2': '1:2',
}

function greatestCommonDivisor(left: number, right: number): number {
  return right === 0 ? left : greatestCommonDivisor(right, left % right)
}

export function formatAspectRatio(
  width?: number | null,
  height?: number | null,
): string {
  if (!width || !height || width <= 0 || height <= 0) return '—'
  const divisor = greatestCommonDivisor(width, height) || 1
  const reduced = `${width / divisor}:${height / divisor}`
  return FRIENDLY_RATIOS[reduced] ?? reduced
}

export function formatDimensions(
  width?: number | null,
  height?: number | null,
): string {
  if (!width || !height) return '—'
  return `${width} × ${height} px`
}

export function formatAspectRatioOrientation(
  width?: number | null,
  height?: number | null,
): string {
  if (!width || !height) return ''
  if (width === height) return 'Square'
  return width > height ? 'Landscape' : 'Portrait'
}

export function formatDuration(seconds?: number | null): string {
  if (seconds === undefined || seconds === null || !Number.isFinite(seconds)) return '—'
  const total = Math.max(0, Math.round(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const remainder = total % 60
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
  }
  return `${minutes}:${String(remainder).padStart(2, '0')}`
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function extractImageInfo(file: File): Promise<MediaFileInfo> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    const finish = (info: MediaFileInfo) => {
      URL.revokeObjectURL(url)
      resolve(info)
    }
    image.onload = () =>
      finish({
        width: image.naturalWidth > 0 ? image.naturalWidth : null,
        height: image.naturalHeight > 0 ? image.naturalHeight : null,
        durationSeconds: null,
      })
    image.onerror = () => finish({ width: null, height: null, durationSeconds: null })
    image.src = url
  })
}

function extractVideoInfo(file: File): Promise<MediaFileInfo> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    const finish = (info: MediaFileInfo) => {
      URL.revokeObjectURL(url)
      resolve(info)
    }
    video.onloadedmetadata = () =>
      finish({
        width: video.videoWidth > 0 ? video.videoWidth : null,
        height: video.videoHeight > 0 ? video.videoHeight : null,
        durationSeconds:
          Number.isFinite(video.duration) && video.duration > 0
            ? Math.round(video.duration * 1000) / 1000
            : null,
      })
    video.onerror = () => finish({ width: null, height: null, durationSeconds: null })
    video.src = url
  })
}

/** Reads dimensions (and video duration) from the browser before upload. */
export async function extractMediaInfo(file: File): Promise<MediaFileInfo> {
  const contentType = inferMediaContentType(file)
  if (contentType.startsWith('image/')) return extractImageInfo(file)
  if (contentType.startsWith('video/')) return extractVideoInfo(file)
  return { width: null, height: null, durationSeconds: null }
}
