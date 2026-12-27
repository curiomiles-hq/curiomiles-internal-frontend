import type { Activity } from '@/pages/supply/activity-data'
import { apiRequest } from './client'

export interface ActivityPayload {
  name: string
  destinationId?: string | null
  destination: string
  categoryId: string
  startLocationId?: string | null
  startLocation: string
  endLocationId?: string | null
  endLocation: string
  durationMinutes: number
  description: string
  photos: string[]
}

export interface ActivityListMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  facets: {
    destinations: string[]
  }
}

export interface ActivityListParams {
  page: number
  limit: number
  q?: string
  destination?: string
  categoryId?: string
  durationMinutes?: number
}

interface DataEnvelope<T> {
  data: T
}

interface ListEnvelope<T> extends DataEnvelope<T> {
  meta: ActivityListMeta
}

export async function listActivities(
  params: ActivityListParams,
  signal?: AbortSignal,
): Promise<ListEnvelope<Activity[]>> {
  const query = new URLSearchParams()
  query.set('page', String(params.page))
  query.set('limit', String(params.limit))
  if (params.q?.trim()) query.set('q', params.q.trim())
  if (params.destination) query.set('destination', params.destination)
  if (params.categoryId) query.set('categoryId', params.categoryId)
  if (params.durationMinutes !== undefined) {
    query.set('durationMinutes', String(params.durationMinutes))
  }

  return apiRequest<ListEnvelope<Activity[]>>('/supply/activities', { query, signal })
}

export async function createActivity(payload: ActivityPayload): Promise<Activity> {
  const response = await apiRequest<DataEnvelope<Activity>>('/supply/activities', {
    method: 'POST',
    body: payload,
  })
  return response.data
}

export async function updateActivity(
  id: string,
  payload: ActivityPayload,
): Promise<Activity> {
  const response = await apiRequest<DataEnvelope<Activity>>(
    `/supply/activities/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: payload },
  )
  return response.data
}
