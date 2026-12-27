import {
  type Country,
  type GeoAncestor,
  type GeoFeatureClass,
  type GeoFeatureCode,
  type GeoListMeta,
  type GeoPlaceDetail,
  type GeoPlaceName,
  type GeoPlaceNearby,
  type GeoPlaceRelation,
  type GeoPlaceSearchItem,
  type GeoPlaceSummary,
  type GeoSearchParams,
} from '@/pages/destination/destination-data'
import { apiRequest } from './client'

interface DataEnvelope<T> {
  data: T
}

interface ListEnvelope<T> {
  data: T
  meta: GeoListMeta
}

export async function searchGeo(
  params: GeoSearchParams,
  signal?: AbortSignal,
): Promise<{ data: GeoPlaceSearchItem[]; meta: GeoListMeta }> {
  const query = new URLSearchParams()
  if (params.q?.trim()) query.set('q', params.q.trim())
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  for (const key of [
    'featureClass',
    'featureCode',
    'countryCode',
    'admin1Code',
    'admin2Code',
    'dataSource',
    'verificationStatus',
    'categoryId',
  ] as const) {
    const value = params[key]
    if (value?.trim()) query.set(key, value.trim())
  }
  return apiRequest<ListEnvelope<GeoPlaceSearchItem[]>>('/geo/search', {
    query,
    signal,
  })
}

export async function suggestGeo(
  q: string,
  signal?: AbortSignal,
): Promise<{ data: GeoPlaceSearchItem[] }> {
  const query = new URLSearchParams()
  query.set('q', q)
  query.set('limit', '8')
  return apiRequest<DataEnvelope<GeoPlaceSearchItem[]>>(
    '/geo/search/suggestions',
    {
      query,
      signal,
    },
  )
}

export async function nearbyGeo(
  params: {
    latitude: number
    longitude: number
    radiusKm?: number
    limit?: number
  },
  signal?: AbortSignal,
): Promise<{ data: GeoPlaceNearby[] }> {
  const query = new URLSearchParams()
  query.set('latitude', String(params.latitude))
  query.set('longitude', String(params.longitude))
  if (params.radiusKm !== undefined)
    query.set('radiusKm', String(params.radiusKm))
  if (params.limit !== undefined) query.set('limit', String(params.limit))
  return apiRequest<DataEnvelope<GeoPlaceNearby[]>>('/geo/search/nearby', {
    query,
    signal,
  })
}

export async function listGeoPlaces(
  params: GeoSearchParams,
  signal?: AbortSignal,
): Promise<{ data: GeoPlaceSummary[]; meta: GeoListMeta }> {
  const query = new URLSearchParams()
  if (params.q?.trim()) query.set('q', params.q.trim())
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  for (const key of [
    'featureClass',
    'featureCode',
    'countryCode',
    'admin1Code',
    'admin2Code',
    'dataSource',
    'verificationStatus',
    'categoryId',
  ] as const) {
    const value = params[key]
    if (value?.trim()) query.set(key, value.trim())
  }
  return apiRequest<ListEnvelope<GeoPlaceSummary[]>>('/geo/places', {
    query,
    signal,
  })
}

export async function getGeoPlace(
  id: string,
  signal?: AbortSignal,
): Promise<GeoPlaceDetail> {
  const response = await apiRequest<DataEnvelope<GeoPlaceDetail>>(
    `/geo/places/${encodeURIComponent(id)}`,
    { signal },
  )
  return response.data
}

export async function getGeoPlaceChildren(
  id: string,
  params: { page?: number; limit?: number; featureClass?: string } = {},
  signal?: AbortSignal,
): Promise<{ data: GeoPlaceSummary[]; meta: GeoListMeta }> {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.featureClass) query.set('featureClass', params.featureClass)
  return apiRequest<ListEnvelope<GeoPlaceSummary[]>>(
    `/geo/places/${encodeURIComponent(id)}/children`,
    { query, signal },
  )
}

export async function getGeoPlaceAncestors(
  id: string,
  signal?: AbortSignal,
): Promise<{ data: GeoAncestor[] }> {
  return apiRequest<DataEnvelope<GeoAncestor[]>>(
    `/geo/places/${encodeURIComponent(id)}/ancestors`,
    { signal },
  )
}

export async function getGeoPlaceRelations(
  id: string,
  signal?: AbortSignal,
): Promise<{ data: GeoPlaceRelation[] }> {
  return apiRequest<DataEnvelope<GeoPlaceRelation[]>>(
    `/geo/places/${encodeURIComponent(id)}/relations`,
    { signal },
  )
}

export async function getGeoPlaceNames(
  id: string,
  params: { page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<{ data: GeoPlaceName[]; meta: GeoListMeta }> {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  return apiRequest<ListEnvelope<GeoPlaceName[]>>(
    `/geo/places/${encodeURIComponent(id)}/names`,
    { query, signal },
  )
}

export async function listCountries(
  params: { q?: string; page?: number; limit?: number } = {},
  signal?: AbortSignal,
): Promise<{ data: Country[]; meta: GeoListMeta }> {
  const query = new URLSearchParams()
  if (params.q?.trim()) query.set('q', params.q.trim())
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  return apiRequest<ListEnvelope<Country[]>>('/geo/countries', {
    query,
    signal,
  })
}

export async function getCountry(
  id: string,
  signal?: AbortSignal,
): Promise<Country> {
  const response = await apiRequest<DataEnvelope<Country>>(
    `/geo/countries/${encodeURIComponent(id)}`,
    { signal },
  )
  return response.data
}

export async function listCountryAdministrativeAreas(
  countryId: string,
  params: {
    level?: 1 | 2
    parentAdmin1Code?: string
    page?: number
    limit?: number
  } = {},
  signal?: AbortSignal,
): Promise<{ data: GeoPlaceSummary[]; meta: GeoListMeta }> {
  const query = new URLSearchParams()
  if (params.level) query.set('level', String(params.level))
  if (params.parentAdmin1Code)
    query.set('parentAdmin1Code', params.parentAdmin1Code)
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  return apiRequest<ListEnvelope<GeoPlaceSummary[]>>(
    `/geo/countries/${encodeURIComponent(countryId)}/administrative-areas`,
    { query, signal },
  )
}

export async function listAdministrativeAreaChildren(
  id: string,
  params: { page?: number; limit?: number; featureClass?: string } = {},
  signal?: AbortSignal,
): Promise<{ data: GeoPlaceSummary[]; meta: GeoListMeta }> {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.featureClass) query.set('featureClass', params.featureClass)
  return apiRequest<ListEnvelope<GeoPlaceSummary[]>>(
    `/geo/administrative-areas/${encodeURIComponent(id)}/children`,
    { query, signal },
  )
}

export async function listFeatureClasses(
  signal?: AbortSignal,
): Promise<{ data: GeoFeatureClass[] }> {
  return apiRequest<DataEnvelope<GeoFeatureClass[]>>('/geo/feature-classes', {
    signal,
  })
}

export async function listFeatureCodes(
  featureClass?: string,
  signal?: AbortSignal,
): Promise<{ data: GeoFeatureCode[] }> {
  const query = new URLSearchParams()
  if (featureClass) query.set('featureClass', featureClass)
  return apiRequest<DataEnvelope<GeoFeatureCode[]>>('/geo/feature-codes', {
    query,
    signal,
  })
}
