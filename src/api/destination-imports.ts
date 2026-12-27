import type {
  GeoImportValidationReport,
  ImportJob,
  ImportJobListMeta,
  ImportJobStatus,
} from '@/pages/destination/destination-data'
import { apiRequest } from './client'

interface DataEnvelope<T> {
  data: T
}

export async function validateGeoImport(
  countryCode: string,
): Promise<GeoImportValidationReport> {
  const response = await apiRequest<DataEnvelope<GeoImportValidationReport>>(
    '/admin/geo/imports/validate',
    { method: 'POST', body: { countryCode } },
  )
  return response.data
}

export async function startGeoImport(payload: {
  countryCode: string
  dryRun?: boolean
}): Promise<ImportJob> {
  const response = await apiRequest<DataEnvelope<ImportJob>>(
    '/admin/geo/imports',
    {
      method: 'POST',
      body: payload,
    },
  )
  return response.data
}

export async function listGeoImports(
  params: {
    page?: number
    limit?: number
    status?: ImportJobStatus
    countryCode?: string
  } = {},
  signal?: AbortSignal,
): Promise<{ data: ImportJob[]; meta: ImportJobListMeta }> {
  const query = new URLSearchParams()
  if (params.page) query.set('page', String(params.page))
  if (params.limit) query.set('limit', String(params.limit))
  if (params.status) query.set('status', params.status)
  if (params.countryCode?.trim())
    query.set('countryCode', params.countryCode.trim())
  return apiRequest<{ data: ImportJob[]; meta: ImportJobListMeta }>(
    '/admin/geo/imports',
    {
      query,
      signal,
    },
  )
}

export async function getGeoImport(
  id: string,
  signal?: AbortSignal,
): Promise<ImportJob> {
  const response = await apiRequest<DataEnvelope<ImportJob>>(
    `/admin/geo/imports/${encodeURIComponent(id)}`,
    { signal },
  )
  return response.data
}

export async function retryGeoImport(id: string): Promise<ImportJob> {
  const response = await apiRequest<DataEnvelope<ImportJob>>(
    `/admin/geo/imports/${encodeURIComponent(id)}/retry`,
    { method: 'POST' },
  )
  return response.data
}
