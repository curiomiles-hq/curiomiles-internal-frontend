const configuredApiBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').trim()
const proxyTarget = (import.meta.env.VITE_PROXY_TARGET || '').trim().replace(/\/$/, '')

// A static production host does not run the Vite dev proxy. When the base is
// relative, prefix it with the backend origin so the deployed app calls the
// API directly instead of the static host.
const resolvedApiBase =
  import.meta.env.PROD && configuredApiBase.startsWith('/') && proxyTarget
    ? `${proxyTarget}${configuredApiBase}`
    : configuredApiBase

const API_BASE_URL = resolvedApiBase.replace(/\/$/, '')
const AUTH_TOKEN_STORAGE_KEY = 'curiomiles.accessToken'

export const UNAUTHORIZED_EVENT = 'curiomiles:unauthorized'

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string): void {
  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token)
  } catch {
    // Storage may be unavailable (private mode); the session stays in memory.
  }
}

export function clearAuthToken(): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage errors.
  }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  query?: URLSearchParams
  signal?: AbortSignal
}

function buildUrl(path: string, query?: URLSearchParams): string {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
  const search = query?.toString()
  return search ? `${url}?${search}` : url
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal } = options
  const token = getAuthToken()
  const headers = new Headers()
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  if (body !== undefined && !isFormData) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server. Check your connection.')
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = text
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      clearAuthToken()
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    const errorPayload = payload as
      | { error?: { code?: string; message?: string; details?: unknown } }
      | null
    throw new ApiError(
      response.status,
      errorPayload?.error?.code ?? 'REQUEST_FAILED',
      errorPayload?.error?.message ?? `Request failed with status ${response.status}.`,
      errorPayload?.error?.details,
    )
  }

  return payload as T
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const details = Array.isArray(error.details)
      ? (error.details as Array<{ message?: string }>)
          .map((detail) => detail.message)
          .filter(Boolean)
      : []
    return details.length > 0 ? `${error.message} (${details.join('; ')})` : error.message
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'Something went wrong.'
}
