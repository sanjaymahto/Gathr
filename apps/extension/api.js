import { DEFAULT_API_BASE_URL } from './config.js'
import { getSession } from './storage.js'

async function resolveBaseUrl() {
  const { apiBaseUrl } = await getSession()
  return (apiBaseUrl || DEFAULT_API_BASE_URL).replace(/\/$/, '')
}

/**
 * @param {string} path
 * @param {{ method?: string, body?: unknown, token?: string | null }} [options]
 */
export async function apiRequest(path, options = {}) {
  const baseUrl = await resolveBaseUrl()
  const { token: storedToken } = await getSession()
  const token = options.token !== undefined ? options.token : storedToken

  const headers = {
    Accept: 'application/json',
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })

  let payload = null
  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) {
    payload = await response.json()
  }

  if (!response.ok) {
    const message =
      payload?.error?.message ||
      (response.status === 401 ? 'Not authenticated' : `Request failed (${response.status})`)
    const error = new Error(message)
    error.status = response.status
    error.code = payload?.error?.code
    throw error
  }

  return payload
}

/**
 * @param {{ email: string, password: string }} credentials
 */
export async function login({ email, password }) {
  const payload = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password, client: 'extension' },
    token: null,
  })
  const data = payload.data
  if (!data?.token) {
    throw new Error('Login succeeded but no token was returned. Is the API updated for extension auth?')
  }
  const { token, ...user } = data
  return { token, user }
}

export async function fetchMe() {
  const payload = await apiRequest('/auth/me')
  return payload.data
}

/**
 * @param {string} url
 * @param {string} [category]
 */
export async function bookmarkUrl(url, category) {
  const body = { url }
  if (category) {
    body.category = category
  }
  const payload = await apiRequest('/bookmarks', {
    method: 'POST',
    body,
  })
  return payload.data
}

export async function fetchCategories() {
  const payload = await apiRequest('/categories')
  return payload.data ?? []
}

/**
 * @param {string} label
 */
export async function createCategory(label) {
  const payload = await apiRequest('/categories', {
    method: 'POST',
    body: { label },
  })
  return payload.data
}
