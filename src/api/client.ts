import type { ApiErrorBody } from './types'

const configuredApiBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').trim()
const proxyTarget = (import.meta.env.VITE_PROXY_TARGET || '').trim().replace(/\/$/, '')

// A static production host does not run the Vite dev proxy. When the base is
// relative, prefix it with the backend origin so the deployed app calls the
// API directly instead of the static host (which would return index.html).
const resolvedApiBase =
  import.meta.env.PROD && configuredApiBase.startsWith('/') && proxyTarget
    ? `${proxyTarget}${configuredApiBase}`
    : configuredApiBase

const API_BASE_URL = resolvedApiBase.replace(/\/$/, '')
const TOKEN_KEY = 'curiomiles.internal.token'

export type QueryValue = string | number | boolean | null | undefined

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Record<string, QueryValue>
  auth?: boolean
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: ApiErrorBody['error']['details']

  constructor(status: number, code: string, message: string, details?: ApiErrorBody['error']['details']) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function getAuthToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function setAuthToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token)
}

export function clearAuthToken(): void {
  sessionStorage.removeItem(TOKEN_KEY)
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
  if (!query) {
    return url
  }

  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value))
    }
  }

  const search = params.toString()
  return search ? `${url}?${search}` : url
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, auth = true } = options
  const headers = new Headers()

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  const token = getAuthToken()
  if (auth && token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(buildUrl(path, query), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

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
    const errorPayload = payload as ApiErrorBody | null
    const error = new ApiError(
      response.status,
      errorPayload?.error?.code ?? 'REQUEST_FAILED',
      errorPayload?.error?.message ?? `Request failed with status ${response.status}.`,
      errorPayload?.error?.details,
    )

    if (response.status === 401) {
      clearAuthToken()
      window.dispatchEvent(new Event('curiomiles:unauthorized'))
    }

    throw error
  }

  return payload as T
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.details?.length) {
      return `${error.message} (${error.details.map((detail) => detail.message).join('; ')})`
    }
    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Something went wrong.'
}
