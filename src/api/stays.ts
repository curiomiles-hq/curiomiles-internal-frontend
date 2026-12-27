import type {
  PhotoTag,
  Stay,
  StayOptionRef,
  StayOptions,
  StayStatus,
} from '@/pages/supply/stay-data'
import { apiRequest } from './client'

export interface StayPhotoPayload {
  url: string
  tag: PhotoTag
  alt?: string
}

export interface StayPayload {
  name: string
  destinationId?: string | null
  destination: string
  locationId?: string | null
  location: string
  typeId: string
  hotelCategoryId: string
  starRating: number
  roomOptionIds: string[]
  mapPinUrl: string
  amenityIds: string[]
  photos: StayPhotoPayload[]
  status: StayStatus
  vendorPocName: string
  vendorPocCountryCode: string
  vendorPocNumber: string
}

export interface StayListMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  facets: {
    destinations: string[]
    locations: string[]
  }
}

export interface StayListParams {
  page: number
  limit: number
  q?: string
  destination?: string
  location?: string
  typeId?: string
  hotelCategoryId?: string
  starRating?: number
  status?: StayStatus
  roomOptionIds?: string[]
  amenityIds?: string[]
}

interface DataEnvelope<T> {
  data: T
}

interface ListEnvelope<T> extends DataEnvelope<T> {
  meta: StayListMeta
}

export async function listStays(
  params: StayListParams,
  signal?: AbortSignal,
): Promise<ListEnvelope<Stay[]>> {
  const query = new URLSearchParams()
  query.set('page', String(params.page))
  query.set('limit', String(params.limit))
  if (params.q?.trim()) query.set('q', params.q.trim())
  if (params.destination) query.set('destination', params.destination)
  if (params.location) query.set('location', params.location)
  if (params.typeId) query.set('typeId', params.typeId)
  if (params.hotelCategoryId) query.set('hotelCategoryId', params.hotelCategoryId)
  if (params.starRating !== undefined) query.set('starRating', String(params.starRating))
  if (params.status) query.set('status', params.status)
  for (const optionId of params.roomOptionIds ?? []) query.append('roomOptionIds', optionId)
  for (const amenityId of params.amenityIds ?? []) query.append('amenityIds', amenityId)

  return apiRequest<ListEnvelope<Stay[]>>('/supply/stays', { query, signal })
}

export async function listStayOptions(signal?: AbortSignal): Promise<{ data: StayOptions }> {
  return apiRequest<{ data: StayOptions }>('/supply/stays/options', { signal })
}

export async function createAmenity(name: string): Promise<StayOptionRef> {
  const response = await apiRequest<DataEnvelope<StayOptionRef>>('/supply/stays/amenities', {
    method: 'POST',
    body: { name },
  })
  return response.data
}

export async function createStay(payload: StayPayload): Promise<Stay> {
  const response = await apiRequest<DataEnvelope<Stay>>('/supply/stays', {
    method: 'POST',
    body: payload,
  })
  return response.data
}

export async function updateStay(id: string, payload: StayPayload): Promise<Stay> {
  const response = await apiRequest<DataEnvelope<Stay>>(
    `/supply/stays/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: payload },
  )
  return response.data
}
