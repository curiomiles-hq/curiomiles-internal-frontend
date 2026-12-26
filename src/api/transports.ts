import type {
  Transport,
  TransportDrivenBy,
  TransportKind,
} from '@/pages/supply/transport-data'
import { apiRequest } from './client'

export interface TransportPayload {
  name: string
  kind: TransportKind
  drivenBy: TransportDrivenBy
  capacity: number
  description: string
  photoUrl: string
}

export interface TransportListMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface TransportListParams {
  page: number
  limit: number
  q?: string
  kind?: TransportKind
  drivenBy?: TransportDrivenBy
}

interface DataEnvelope<T> {
  data: T
}

interface ListEnvelope<T> extends DataEnvelope<T> {
  meta: TransportListMeta
}

export async function listTransports(
  params: TransportListParams,
  signal?: AbortSignal,
): Promise<ListEnvelope<Transport[]>> {
  const query = new URLSearchParams()
  query.set('page', String(params.page))
  query.set('limit', String(params.limit))
  if (params.q?.trim()) query.set('q', params.q.trim())
  if (params.kind) query.set('kind', params.kind)
  if (params.drivenBy) query.set('drivenBy', params.drivenBy)

  return apiRequest<ListEnvelope<Transport[]>>('/supply/transports', { query, signal })
}

export async function createTransport(payload: TransportPayload): Promise<Transport> {
  const response = await apiRequest<DataEnvelope<Transport>>('/supply/transports', {
    method: 'POST',
    body: payload,
  })
  return response.data
}

export async function updateTransport(
  id: string,
  payload: TransportPayload,
): Promise<Transport> {
  const response = await apiRequest<DataEnvelope<Transport>>(
    `/supply/transports/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: payload },
  )
  return response.data
}
