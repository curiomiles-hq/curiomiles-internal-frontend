import type {
  NamedRef,
  PermissionKey,
  PermissionRule,
  PermissionSettings,
  PermissionTargetType,
} from '@/pages/access/access-data'
import { apiRequest } from './client'

interface DataEnvelope<T> {
  data: T
}

export async function listDepartments(signal?: AbortSignal): Promise<{ data: NamedRef[] }> {
  return apiRequest<{ data: NamedRef[] }>('/access/departments', { signal })
}

export async function createDepartment(name: string): Promise<NamedRef> {
  const response = await apiRequest<DataEnvelope<NamedRef>>('/access/departments', {
    method: 'POST',
    body: { name },
  })
  return response.data
}

export async function updateDepartment(id: string, name: string): Promise<NamedRef> {
  const response = await apiRequest<DataEnvelope<NamedRef>>(
    `/access/departments/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: { name } },
  )
  return response.data
}

export async function deleteDepartment(id: string): Promise<{ id: string }> {
  const response = await apiRequest<DataEnvelope<{ id: string }>>(
    `/access/departments/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
  return response.data
}

export async function listDesignations(signal?: AbortSignal): Promise<{ data: NamedRef[] }> {
  return apiRequest<{ data: NamedRef[] }>('/access/designations', { signal })
}

export async function createDesignation(name: string): Promise<NamedRef> {
  const response = await apiRequest<DataEnvelope<NamedRef>>('/access/designations', {
    method: 'POST',
    body: { name },
  })
  return response.data
}

export async function updateDesignation(id: string, name: string): Promise<NamedRef> {
  const response = await apiRequest<DataEnvelope<NamedRef>>(
    `/access/designations/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: { name } },
  )
  return response.data
}

export async function deleteDesignation(id: string): Promise<{ id: string }> {
  const response = await apiRequest<DataEnvelope<{ id: string }>>(
    `/access/designations/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  )
  return response.data
}

export async function getPermissionSettings(
  signal?: AbortSignal,
): Promise<{ data: PermissionSettings }> {
  return apiRequest<{ data: PermissionSettings }>('/access/permissions', { signal })
}

export async function setPermissionRule(
  targetType: PermissionTargetType,
  targetId: string,
  permissions: PermissionKey[],
): Promise<PermissionRule> {
  const response = await apiRequest<DataEnvelope<PermissionRule>>('/access/permissions', {
    method: 'PUT',
    body: { targetType, targetId, permissions },
  })
  return response.data
}

export async function getUserPermissions(
  userId: string,
  signal?: AbortSignal,
): Promise<{ data: { userId: string; permissions: PermissionKey[] } }> {
  return apiRequest<{ data: { userId: string; permissions: PermissionKey[] } }>(
    `/access/users/${encodeURIComponent(userId)}/permissions`,
    { signal },
  )
}
