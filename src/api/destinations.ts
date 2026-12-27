import type {
  Destination,
  DestinationCategory,
  DestinationListMeta,
  DestinationListParams,
  DestinationOverview,
  DestinationPayload,
} from '@/pages/destination/destination-data'
import { apiRequest } from './client'

interface DataEnvelope<T> {
  data: T
}

interface ListEnvelope<T> {
  data: T
  meta: DestinationListMeta
}

function listQuery(params: DestinationListParams): URLSearchParams {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.q?.trim()) query.set('q', params.q.trim())
  for (const key of [
    'categoryId',
    'subcategoryId',
    'countryCode',
    'status',
    'verificationStatus',
    'publicationStatus',
    'createdBy',
  ] as const) {
    const value = params[key]
    if (value?.trim()) query.set(key, value.trim())
  }
  return query
}

export async function listDestinations(
  params: DestinationListParams,
  signal?: AbortSignal,
): Promise<{ data: Destination[]; meta: DestinationListMeta }> {
  return apiRequest<ListEnvelope<Destination[]>>('/destinations', {
    query: listQuery(params),
    signal,
  })
}

export async function searchDestinations(
  params: DestinationListParams,
  signal?: AbortSignal,
): Promise<{ data: Destination[]; meta: DestinationListMeta }> {
  return apiRequest<ListEnvelope<Destination[]>>('/destinations/search', {
    query: listQuery(params),
    signal,
  })
}

export async function getDestination(
  id: string,
  signal?: AbortSignal,
): Promise<Destination> {
  const response = await apiRequest<DataEnvelope<Destination>>(
    `/destinations/${encodeURIComponent(id)}`,
    { signal },
  )
  return response.data
}

export async function createDestination(
  payload: DestinationPayload,
): Promise<Destination> {
  const response = await apiRequest<DataEnvelope<Destination>>(
    '/destinations',
    {
      method: 'POST',
      body: payload,
    },
  )
  return response.data
}

export async function updateDestination(
  id: string,
  payload: Omit<DestinationPayload, 'status'>,
): Promise<Destination> {
  const response = await apiRequest<DataEnvelope<Destination>>(
    `/destinations/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: payload },
  )
  return response.data
}

export async function transitionDestination(
  id: string,
  action: 'submit-review' | 'verify' | 'publish' | 'archive',
): Promise<Destination> {
  const response = await apiRequest<DataEnvelope<Destination>>(
    `/destinations/${encodeURIComponent(id)}/${action}`,
    { method: 'POST' },
  )
  return response.data
}

export async function getDestinationOverview(
  signal?: AbortSignal,
): Promise<DestinationOverview> {
  const response = await apiRequest<DataEnvelope<DestinationOverview>>(
    '/destinations/overview',
    { signal },
  )
  return response.data
}

export async function listDestinationCategories(
  includeInactive = true,
  signal?: AbortSignal,
): Promise<{ data: DestinationCategory[] }> {
  const query = new URLSearchParams()
  query.set('includeInactive', includeInactive ? 'true' : 'false')
  return apiRequest<DataEnvelope<DestinationCategory[]>>(
    '/destination-categories',
    {
      query,
      signal,
    },
  )
}

export async function createDestinationCategory(payload: {
  name: string
  parentId?: string | null
  description?: string
  isActive?: boolean
  sortOrder?: number
}): Promise<DestinationCategory> {
  const response = await apiRequest<DataEnvelope<DestinationCategory>>(
    '/destination-categories',
    { method: 'POST', body: payload },
  )
  return response.data
}

export async function updateDestinationCategory(
  id: string,
  payload: Partial<{
    name: string
    parentId: string | null
    description: string
    isActive: boolean
    sortOrder: number
  }>,
): Promise<DestinationCategory> {
  const response = await apiRequest<DataEnvelope<DestinationCategory>>(
    `/destination-categories/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: payload },
  )
  return response.data
}
