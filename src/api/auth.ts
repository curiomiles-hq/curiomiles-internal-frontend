import type { PermissionKey } from '@/pages/access/access-data'
import type { User } from '@/pages/users/user-data'
import { apiRequest } from './client'

export interface AuthProfile {
  user: User
  permissions: PermissionKey[]
}

export interface AuthSession extends AuthProfile {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: string
}

interface DataEnvelope<T> {
  data: T
}

export async function loginWithGoogle(idToken: string): Promise<AuthSession> {
  const response = await apiRequest<DataEnvelope<AuthSession>>('/auth/google', {
    method: 'POST',
    body: { idToken },
  })
  return response.data
}

export async function getCurrentSession(signal?: AbortSignal): Promise<AuthProfile> {
  const response = await apiRequest<DataEnvelope<AuthProfile>>('/auth/me', { signal })
  return response.data
}
