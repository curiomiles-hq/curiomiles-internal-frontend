import { apiRequest } from './client'

export type MediaType = 'image' | 'video'
export type MediaSource = 'internal' | 'vendor'

export interface MediaFolder {
  id: string
  name: string
  description: string
  assetCount: number
  createdAt: string
  updatedAt: string
}

export interface MediaAsset {
  id: string
  folderId: string
  fileName: string
  key: string
  url: string
  mimeType: string
  mediaType: MediaType
  sizeBytes: number
  width: number | null
  height: number | null
  durationSeconds: number | null
  title: string
  alt: string
  destinationId: string | null
  destinationName: string | null
  tags: string[]
  source: MediaSource
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface MediaTagSummary {
  name: string
  assetCount: number
}

export interface MediaConfig {
  directUpload: boolean
  maxImageUploadMb: number
  maxVideoUploadMb: number
}

export interface MediaUploadMetadata {
  title: string
  alt?: string
  destinationId?: string | null
  tags?: string[]
  source: MediaSource
  width?: number
  height?: number
  durationSeconds?: number
}

export interface MediaUploadTicket {
  uploadUrl: string
  method: 'PUT'
  headers: Record<string, string>
  key: string
  expiresInSeconds: number
}

export interface MediaAssetUpdatePayload {
  title?: string
  alt?: string
  destinationId?: string | null
  tags?: string[]
  source?: MediaSource
}

export interface MediaAssetListMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface MediaFolderPayload {
  name: string
  description?: string
}

export interface MediaAssetListParams {
  folderId?: string
  q?: string
  mediaType?: MediaType
  source?: MediaSource
  destinationId?: string
  tag?: string
  page: number
  limit: number
}

interface DataEnvelope<T> {
  data: T
}

interface ListEnvelope<T> extends DataEnvelope<T> {
  meta: MediaAssetListMeta
}

export async function getMediaConfig(signal?: AbortSignal): Promise<MediaConfig> {
  const response = await apiRequest<DataEnvelope<MediaConfig>>('/media/config', { signal })
  return response.data
}

export async function listMediaTags(
  q?: string,
  signal?: AbortSignal,
): Promise<DataEnvelope<MediaTagSummary[]>> {
  const query = new URLSearchParams()
  if (q?.trim()) query.set('q', q.trim())
  return apiRequest<DataEnvelope<MediaTagSummary[]>>('/media/tags', {
    query: query.toString() ? query : undefined,
    signal,
  })
}

export async function listMediaFolders(signal?: AbortSignal): Promise<DataEnvelope<MediaFolder[]>> {
  return apiRequest<DataEnvelope<MediaFolder[]>>('/media/folders', { signal })
}

export async function createMediaFolder(payload: MediaFolderPayload): Promise<MediaFolder> {
  const response = await apiRequest<DataEnvelope<MediaFolder>>('/media/folders', {
    method: 'POST',
    body: payload,
  })
  return response.data
}

export async function updateMediaFolder(
  id: string,
  payload: MediaFolderPayload,
): Promise<MediaFolder> {
  const response = await apiRequest<DataEnvelope<MediaFolder>>(
    `/media/folders/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: payload },
  )
  return response.data
}

export async function deleteMediaFolder(id: string): Promise<{ id: string }> {
  const response = await apiRequest<DataEnvelope<{ id: string }>>(
    `/media/folders/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
  return response.data
}

export async function listMediaAssets(
  params: MediaAssetListParams,
  signal?: AbortSignal,
): Promise<ListEnvelope<MediaAsset[]>> {
  const query = new URLSearchParams()
  query.set('page', String(params.page))
  query.set('limit', String(params.limit))
  if (params.folderId) query.set('folderId', params.folderId)
  if (params.q?.trim()) query.set('q', params.q.trim())
  if (params.mediaType) query.set('mediaType', params.mediaType)
  if (params.source) query.set('source', params.source)
  if (params.destinationId) query.set('destinationId', params.destinationId)
  if (params.tag) query.set('tag', params.tag)
  return apiRequest<ListEnvelope<MediaAsset[]>>('/media/assets', { query, signal })
}

export async function uploadMediaAsset(
  folderId: string,
  file: File,
  metadata: MediaUploadMetadata,
): Promise<MediaAsset> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('title', metadata.title)
  if (metadata.alt?.trim()) formData.append('alt', metadata.alt.trim())
  if (metadata.destinationId) formData.append('destinationId', metadata.destinationId)
  formData.append('source', metadata.source)
  if (metadata.width !== undefined) formData.append('width', String(metadata.width))
  if (metadata.height !== undefined) formData.append('height', String(metadata.height))
  if (metadata.durationSeconds !== undefined) {
    formData.append('durationSeconds', String(metadata.durationSeconds))
  }
  for (const tag of metadata.tags ?? []) {
    formData.append('tags', tag)
  }
  const response = await apiRequest<DataEnvelope<MediaAsset>>(
    `/media/folders/${encodeURIComponent(folderId)}/assets`,
    { method: 'POST', body: formData },
  )
  return response.data
}

export async function presignMediaUpload(input: {
  folderId: string
  fileName: string
  contentType: string
  sizeBytes: number
} & MediaUploadMetadata): Promise<MediaUploadTicket> {
  const response = await apiRequest<DataEnvelope<MediaUploadTicket>>('/media/uploads/presign', {
    method: 'POST',
    body: input,
  })
  return response.data
}

export async function completeMediaUpload(input: {
  folderId: string
  key: string
  fileName: string
} & MediaUploadMetadata): Promise<MediaAsset> {
  const response = await apiRequest<DataEnvelope<MediaAsset>>('/media/uploads/complete', {
    method: 'POST',
    body: input,
  })
  return response.data
}

export async function updateMediaAsset(
  id: string,
  payload: MediaAssetUpdatePayload,
): Promise<MediaAsset> {
  const response = await apiRequest<DataEnvelope<MediaAsset>>(
    `/media/assets/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: payload },
  )
  return response.data
}

export async function deleteMediaAsset(id: string): Promise<{ id: string }> {
  const response = await apiRequest<DataEnvelope<{ id: string }>>(
    `/media/assets/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
  return response.data
}
