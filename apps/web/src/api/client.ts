import { toast } from 'sonner'

const API_BASE = import.meta.env.VITE_API_URL ?? '/api/v1'

export class ApiClientError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message)
    this.name = 'ApiClientError'
  }
}

type UnauthorizedHandler = () => void

let onUnauthorized: UnauthorizedHandler | null = null

export const setUnauthorizedHandler = (handler: UnauthorizedHandler | null) => {
  onUnauthorized = handler
}

export type ApiClientOptions = RequestInit & {
  suppressErrorToast?: boolean
}

const showErrorToast = (message: string, suppress?: boolean) => {
  if (suppress) return
  toast.error(message)
}

export const apiClient = async <T>(
  path: string,
  options?: ApiClientOptions,
): Promise<T> => {
  const { suppressErrorToast, ...requestInit } = options ?? {}
  const headers = new Headers(requestInit.headers)
  const shouldSuppressToast = suppressErrorToast || path === '/auth/me'

  if (requestInit.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response

  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...requestInit,
      headers,
      credentials: 'include',
    })
  } catch {
    const message = 'Unable to reach the server. Please check your connection and try again.'
    showErrorToast(message, shouldSuppressToast)
    throw new ApiClientError('NETWORK_ERROR', message)
  }

  if (response.status === 204) {
    return undefined as T
  }

  let payload: unknown = null

  try {
    const text = await response.text()
    payload = text ? JSON.parse(text) : null
  } catch {
    if (!response.ok) {
      const message = 'Request failed'
      showErrorToast(message, shouldSuppressToast)
      throw new ApiClientError('UNKNOWN_ERROR', message)
    }

    const message = 'Received an invalid response from the server.'
    showErrorToast(message, shouldSuppressToast)
    throw new ApiClientError('INVALID_RESPONSE', message)
  }

  if (!response.ok) {
    const errorPayload = payload as { error?: { code?: string; message?: string } } | null
    const code = errorPayload?.error?.code ?? 'UNKNOWN_ERROR'
    const message = errorPayload?.error?.message ?? 'Request failed'

    if (response.status === 401 && path !== '/auth/me' && path !== '/auth/login') {
      onUnauthorized?.()
    }

    showErrorToast(message, shouldSuppressToast)
    throw new ApiClientError(code, message)
  }

  return payload as T
}
