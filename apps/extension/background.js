import { bookmarkUrl } from './api.js'
import { getSession } from './storage.js'

const MENU_ID = 'gathr-save-bookmark'

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: 'Bookmark in Gathr',
      contexts: ['page', 'link'],
    })
  })
})

/**
 * @param {string} text
 * @param {'ok' | 'err'} kind
 */
async function setBadge(text, kind) {
  await chrome.action.setBadgeText({ text })
  await chrome.action.setBadgeBackgroundColor({
    color: kind === 'ok' ? '#0f766e' : '#b91c1c',
  })
  setTimeout(() => {
    chrome.action.setBadgeText({ text: '' })
  }, 2500)
}

/**
 * @param {string | undefined} url
 */
async function saveUrl(url) {
  if (!url || !(url.startsWith('http://') || url.startsWith('https://'))) {
    await setBadge('!', 'err')
    return
  }

  const { token } = await getSession()
  if (!token) {
    await setBadge('?', 'err')
    return
  }

  try {
    const { lastCategorySlug } = await getSession()
    const result = await bookmarkUrl(url, lastCategorySlug || 'GENERAL')
    await setBadge(result?.isNew === false ? '✓' : '✓', 'ok')
  } catch (error) {
    console.error('Gathr save failed', error)
    await setBadge('!', 'err')
  }
}

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID) return
  const url = info.linkUrl || info.pageUrl || tab?.url
  await saveUrl(url)
})
