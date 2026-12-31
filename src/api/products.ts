import type {
  Product,
  ProductListMeta,
  ProductListParams,
  ProductOption,
  ProductInclusionExclusionFaqPayload,
  ProductMediaPayload,
  ProductItineraryPayload,
  ProductPackage,
  ProductPayload,
  ProductPublishingChecklist,
} from '@/pages/products/product-data'
import { apiRequest } from './client'

interface DataEnvelope<T> {
  data: T
}

interface ListEnvelope<T> {
  data: T
  meta: ProductListMeta
}

function listQuery(params: ProductListParams): URLSearchParams {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.q?.trim()) query.set('q', params.q.trim())
  for (const key of [
    'lifecycle',
    'visibility',
    'operatedBy',
    'productType',
    'departureMode',
    'destinationId',
    'audienceId',
    'themeId',
  ] as const) {
    const value = params[key]
    if (value?.trim()) query.set(key, value.trim())
  }
  return query
}

export async function listProducts(
  params: ProductListParams,
  signal?: AbortSignal,
): Promise<ListEnvelope<Product[]>> {
  return apiRequest<ListEnvelope<Product[]>>('/products', {
    query: listQuery(params),
    signal,
  })
}

export async function getProduct(
  id: string,
  signal?: AbortSignal,
): Promise<Product> {
  const response = await apiRequest<DataEnvelope<Product>>(
    `/products/${encodeURIComponent(id)}`,
    { signal },
  )
  return response.data
}

export async function createProduct(payload: ProductPayload): Promise<Product> {
  const response = await apiRequest<DataEnvelope<Product>>('/products', {
    method: 'POST',
    body: payload,
  })
  return response.data
}

export async function updateProduct(
  id: string,
  payload: ProductPayload,
): Promise<Product> {
  const response = await apiRequest<DataEnvelope<Product>>(
    `/products/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: payload },
  )
  return response.data
}

export async function updateProductPackages(
  id: string,
  packages: ProductPackage[],
): Promise<Product> {
  const response = await apiRequest<DataEnvelope<Product>>(
    `/products/${encodeURIComponent(id)}/packages`,
    { method: 'PUT', body: { packages } },
  )
  return response.data
}

export async function updateProductItinerary(
  id: string,
  itinerary: ProductItineraryPayload,
): Promise<Product> {
  const response = await apiRequest<DataEnvelope<Product>>(
    `/products/${encodeURIComponent(id)}/itinerary`,
    { method: 'PUT', body: itinerary },
  )
  return response.data
}

export async function updateProductInclusionExclusionFaq(
  id: string,
  payload: ProductInclusionExclusionFaqPayload,
): Promise<Product> {
  const response = await apiRequest<DataEnvelope<Product>>(
    `/products/${encodeURIComponent(id)}/inclusion-exclusion-faq`,
    { method: 'PUT', body: payload },
  )
  return response.data
}

export async function updateProductMedia(
  id: string,
  payload: ProductMediaPayload,
): Promise<Product> {
  const response = await apiRequest<DataEnvelope<Product>>(
    `/products/${encodeURIComponent(id)}/media`,
    { method: 'PUT', body: payload },
  )
  return response.data
}

export async function getProductPublishingChecks(
  id: string,
  signal?: AbortSignal,
): Promise<ProductPublishingChecklist> {
  const response = await apiRequest<DataEnvelope<ProductPublishingChecklist>>(
    `/products/${encodeURIComponent(id)}/publishing-checks`,
    { signal },
  )
  return response.data
}

export async function saveProductDraft(id: string): Promise<Product> {
  const response = await apiRequest<DataEnvelope<Product>>(
    `/products/${encodeURIComponent(id)}/save-draft`,
    { method: 'POST' },
  )
  return response.data
}

export async function publishProduct(id: string): Promise<Product> {
  const response = await apiRequest<DataEnvelope<Product>>(
    `/products/${encodeURIComponent(id)}/publish`,
    { method: 'POST' },
  )
  return response.data
}

export async function listProductAudiences(
  signal?: AbortSignal,
): Promise<{ data: ProductOption[] }> {
  return apiRequest<DataEnvelope<ProductOption[]>>('/products/audiences', { signal })
}

export async function createProductAudience(name: string): Promise<ProductOption> {
  const response = await apiRequest<DataEnvelope<ProductOption>>('/products/audiences', {
    method: 'POST',
    body: { name },
  })
  return response.data
}

export async function listProductThemes(
  signal?: AbortSignal,
): Promise<{ data: ProductOption[] }> {
  return apiRequest<DataEnvelope<ProductOption[]>>('/products/themes', { signal })
}

export async function createProductTheme(name: string): Promise<ProductOption> {
  const response = await apiRequest<DataEnvelope<ProductOption>>('/products/themes', {
    method: 'POST',
    body: { name },
  })
  return response.data
}
