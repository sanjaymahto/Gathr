const TOKEN_KEY = 'token'
const USER_KEY = 'user'
const API_BASE_KEY = 'apiBaseUrl'
const LAST_CATEGORY_KEY = 'lastCategorySlug'

/**
 * @returns {Promise<{ token: string | null, user: object | null, apiBaseUrl: string | null, lastCategorySlug: string | null }>}
 */
export async function getSession() {
  const result = await chrome.storage.local.get([
    TOKEN_KEY,
    USER_KEY,
    API_BASE_KEY,
    LAST_CATEGORY_KEY,
  ])
  return {
    token: result[TOKEN_KEY] ?? null,
    user: result[USER_KEY] ?? null,
    apiBaseUrl: result[API_BASE_KEY] ?? null,
    lastCategorySlug: result[LAST_CATEGORY_KEY] ?? null,
  }
}

/**
 * @param {{ token: string, user: object }} session
 */
export async function setSession({ token, user }) {
  await chrome.storage.local.set({
    [TOKEN_KEY]: token,
    [USER_KEY]: user,
  })
}

export async function clearSession() {
  await chrome.storage.local.remove([TOKEN_KEY, USER_KEY])
}

/**
 * @param {string} slug
 */
export async function setLastCategorySlug(slug) {
  await chrome.storage.local.set({ [LAST_CATEGORY_KEY]: slug })
}

/**
 * @param {string} apiBaseUrl
 */
export async function setApiBaseUrl(apiBaseUrl) {
  await chrome.storage.local.set({ [API_BASE_KEY]: apiBaseUrl })
}
