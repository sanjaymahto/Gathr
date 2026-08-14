import { bookmarkUrl, createCategory, fetchCategories, fetchMe, login } from './api.js'
import { clearSession, getSession, setLastCategorySlug, setSession } from './storage.js'

const loginForm = document.getElementById('login-form')
const loginError = document.getElementById('login-error')
const loginBtn = document.getElementById('login-btn')
const userEmail = document.getElementById('user-email')
const pageUrlEl = document.getElementById('page-url')
const categorySelect = document.getElementById('category-select')
const newCategoryToggle = document.getElementById('new-category-toggle')
const newCategoryForm = document.getElementById('new-category-form')
const newCategoryLabel = document.getElementById('new-category-label')
const createCategoryBtn = document.getElementById('create-category-btn')
const cancelCategoryBtn = document.getElementById('cancel-category-btn')
const categoryError = document.getElementById('category-error')
const saveBtn = document.getElementById('save-btn')
const saveStatus = document.getElementById('save-status')
const logoutBtn = document.getElementById('logout-btn')

const FALLBACK_CATEGORIES = [{ slug: 'GENERAL', label: 'General' }]

/** @type {Array<{ slug: string, label: string }>} */
let cachedCategories = [...FALLBACK_CATEGORIES]

function show(view) {
  document.body.dataset.view = view === 'save' ? 'save' : 'login'
}

function setLoginError(message) {
  if (!message) {
    loginError.hidden = true
    loginError.textContent = ''
    return
  }
  loginError.hidden = false
  loginError.textContent = message
}

function setSaveStatus(message, kind) {
  if (!message) {
    saveStatus.hidden = true
    saveStatus.textContent = ''
    saveStatus.className = 'status'
    return
  }
  saveStatus.hidden = false
  saveStatus.textContent = message
  saveStatus.className = `status ${kind}`
}

function setCategoryError(message) {
  if (!message) {
    categoryError.hidden = true
    categoryError.textContent = ''
    return
  }
  categoryError.hidden = false
  categoryError.textContent = message
}

function setCreatingCategory(isCreating) {
  newCategoryForm.hidden = !isCreating
  categorySelect.hidden = isCreating
  newCategoryToggle.hidden = isCreating
  if (!isCreating) {
    newCategoryLabel.value = ''
    setCategoryError('')
  } else {
    setSaveStatus('', null)
    setTimeout(() => newCategoryLabel.focus(), 0)
  }
}

async function getActiveTabUrl() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
  return tabs[0]?.url ?? ''
}

function isSavableUrl(url) {
  return Boolean(url && (url.startsWith('http://') || url.startsWith('https://')))
}

/**
 * @param {Array<{ slug: string, label: string }>} categories
 * @param {string | null} preferredSlug
 */
function populateCategories(categories, preferredSlug) {
  const list = categories.length > 0 ? categories : FALLBACK_CATEGORIES
  cachedCategories = list
  categorySelect.innerHTML = ''
  for (const category of list) {
    const option = document.createElement('option')
    option.value = category.slug
    option.textContent = category.label
    categorySelect.appendChild(option)
  }

  const slugs = list.map((category) => category.slug)
  if (preferredSlug && slugs.includes(preferredSlug)) {
    categorySelect.value = preferredSlug
  } else if (slugs.includes('GENERAL')) {
    categorySelect.value = 'GENERAL'
  } else {
    categorySelect.value = slugs[0]
  }
}

async function loadCategories(preferredSlug) {
  const { lastCategorySlug } = await getSession()
  const preferred = preferredSlug ?? lastCategorySlug
  try {
    const categories = await fetchCategories()
    populateCategories(categories, preferred)
  } catch (error) {
    console.warn('Could not load categories', error)
    populateCategories(FALLBACK_CATEGORIES, preferred)
  }
}

/**
 * Switch to save UI immediately, then fill tab URL + categories.
 * @param {{ email?: string } | null} user
 */
async function showSaveView(user) {
  userEmail.textContent = user?.email ?? 'you'
  setSaveStatus('', null)
  setCreatingCategory(false)
  setLoginError('')
  loginForm.reset()
  show('save')

  const url = await getActiveTabUrl()
  pageUrlEl.textContent = url || 'No page URL'
  pageUrlEl.title = url || ''
  saveBtn.disabled = !isSavableUrl(url)
  await loadCategories()
}

async function bootstrap() {
  const { token, user } = await getSession()

  if (!token) {
    show('login')
    return
  }

  // Already signed in — show save UI right away (no loading copy)
  await showSaveView(user)

  try {
    const me = await fetchMe()
    await setSession({ token, user: me })
    userEmail.textContent = me.email ?? userEmail.textContent
  } catch (error) {
    if (error.status === 401) {
      await clearSession()
      loginForm.reset()
      show('login')
      setLoginError('Session expired. Please log in again.')
    }
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  setLoginError('')
  loginBtn.disabled = true

  const email = document.getElementById('email').value.trim()
  const password = document.getElementById('password').value

  try {
    const { token, user } = await login({ email, password })
    await setSession({ token, user })
    await showSaveView(user)
  } catch (error) {
    setLoginError(error.message || 'Login failed')
  } finally {
    loginBtn.disabled = false
  }
})

categorySelect.addEventListener('change', async () => {
  if (categorySelect.value) {
    await setLastCategorySlug(categorySelect.value)
  }
})

newCategoryToggle.addEventListener('click', () => {
  setCreatingCategory(true)
})

cancelCategoryBtn.addEventListener('click', () => {
  setCreatingCategory(false)
})

async function handleCreateCategory() {
  const label = newCategoryLabel.value.trim()
  setCategoryError('')

  if (label.length < 2) {
    setCategoryError('Name must be at least 2 characters.')
    return
  }

  createCategoryBtn.disabled = true
  createCategoryBtn.textContent = 'Creating…'

  try {
    const created = await createCategory(label)
    await setLastCategorySlug(created.slug)
    await loadCategories(created.slug)
    setCreatingCategory(false)
    setSaveStatus(`Category “${created.label}” created.`, 'ok')
  } catch (error) {
    if (error.status === 401) {
      await clearSession()
      show('login')
      setLoginError('Session expired. Please log in again.')
      return
    }
    setCategoryError(error.message || 'Could not create category. Try a different name.')
  } finally {
    createCategoryBtn.disabled = false
    createCategoryBtn.textContent = 'Create'
  }
}

createCategoryBtn.addEventListener('click', () => {
  handleCreateCategory()
})

newCategoryLabel.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault()
    handleCreateCategory()
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    setCreatingCategory(false)
  }
})

saveBtn.addEventListener('click', async () => {
  setSaveStatus('', null)
  saveBtn.disabled = true
  const url = await getActiveTabUrl()
  const category = categorySelect.value || 'GENERAL'

  if (!isSavableUrl(url)) {
    setSaveStatus('This page cannot be bookmarked (need http/https).', 'err')
    saveBtn.disabled = false
    return
  }

  if (!newCategoryForm.hidden) {
    setSaveStatus('Finish or cancel creating a category first.', 'err')
    saveBtn.disabled = false
    return
  }

  try {
    await setLastCategorySlug(category)
    const result = await bookmarkUrl(url, category)
    const savedLabel =
      cachedCategories.find((item) => item.slug === category)?.label ||
      categorySelect.options[categorySelect.selectedIndex]?.textContent ||
      category
    setSaveStatus(
      result?.isNew === false
        ? `Already bookmarked (${savedLabel}).`
        : `Bookmarked in Gathr · ${savedLabel}.`,
      'ok',
    )
  } catch (error) {
    if (error.status === 401) {
      await clearSession()
      show('login')
      setLoginError('Session expired. Please log in again.')
      return
    }
    setSaveStatus(error.message || 'Bookmark failed', 'err')
  } finally {
    const currentUrl = await getActiveTabUrl()
    saveBtn.disabled = !isSavableUrl(currentUrl)
  }
})

logoutBtn.addEventListener('click', async () => {
  await clearSession()
  loginForm.reset()
  setLoginError('')
  setCreatingCategory(false)
  show('login')
})

bootstrap()
