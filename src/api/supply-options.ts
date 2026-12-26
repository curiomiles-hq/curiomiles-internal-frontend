import type {
  SupplyOptionCategory,
  SupplyOptionItem,
  SupplyOptionsGroups,
} from '@/pages/supply/supply-option-data'
import { apiRequest } from './client'

interface DataEnvelope<T> {
  data: T
}

export async function listSupplyOptions(
  signal?: AbortSignal,
): Promise<{ data: SupplyOptionsGroups }> {
  return apiRequest<{ data: SupplyOptionsGroups }>('/supply/options', { signal })
}

export async function createSupplyOption(
  category: SupplyOptionCategory,
  name: string,
): Promise<SupplyOptionItem> {
  const response = await apiRequest<DataEnvelope<SupplyOptionItem>>('/supply/options', {
    method: 'POST',
    body: { category, name },
  })
  return response.data
}

export async function updateSupplyOption(
  id: string,
  name: string,
): Promise<SupplyOptionItem> {
  const response = await apiRequest<DataEnvelope<SupplyOptionItem>>(
    `/supply/options/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: { name } },
  )
  return response.data
}

export async function deleteSupplyOption(id: string): Promise<{ id: string }> {
  const response = await apiRequest<DataEnvelope<{ id: string }>>(
    `/supply/options/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
  return response.data
}
