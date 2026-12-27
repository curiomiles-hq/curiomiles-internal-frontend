import type { User } from '@/pages/users/user-data'
import { apiRequest } from './client'

export interface UserPayload {
  firstName: string
  lastName: string
  phoneCountryCode: string
  phoneNumber: string
  email: string
  designation: string
  department: string
}

export interface UserListMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  facets: {
    departments: string[]
    designations: string[]
  }
}

export interface UserListParams {
  page: number
  limit: number
  q?: string
  department?: string
  designation?: string
}

interface DataEnvelope<T> {
  data: T
}

interface ListEnvelope<T> extends DataEnvelope<T> {
  meta: UserListMeta
}

export async function listUsers(
  params: UserListParams,
  signal?: AbortSignal,
): Promise<ListEnvelope<User[]>> {
  const query = new URLSearchParams()
  query.set('page', String(params.page))
  query.set('limit', String(params.limit))
  if (params.q?.trim()) query.set('q', params.q.trim())
  if (params.department) query.set('department', params.department)
  if (params.designation) query.set('designation', params.designation)

  return apiRequest<ListEnvelope<User[]>>('/users', { query, signal })
}

export async function createUser(payload: UserPayload): Promise<User> {
  const response = await apiRequest<DataEnvelope<User>>('/users', {
    method: 'POST',
    body: payload,
  })
  return response.data
}

export async function updateUser(id: string, payload: UserPayload): Promise<User> {
  const response = await apiRequest<DataEnvelope<User>>(`/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  })
  return response.data
}
