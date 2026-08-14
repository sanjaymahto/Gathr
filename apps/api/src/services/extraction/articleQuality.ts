import type { NormalizedArticle } from '@gathr/shared'

/** Bot walls / challenge pages (also used by digest expander) */
export const BOT_WALL_TITLE_RE =
  /are you a robot|access denied|just a moment|attention required|captcha|cloudflare/i

const INFRA_RE = /sitemap|robots\.txt|cdn-cgi/i

/**
 * Reject challenge pages, infra URLs, and non-article homepage stubs
 * so preview validation does not treat junk as success.
 */
export const isQualityArticle = (
  article: NormalizedArticle,
  sourceUrl: string,
): boolean => {
  const title = article.title?.trim() ?? ''
  if (!title) return false
  if (BOT_WALL_TITLE_RE.test(title)) return false
  if (INFRA_RE.test(title) || INFRA_RE.test(article.url)) return false

  let sourceHost = ''
  try {
    sourceHost = new URL(sourceUrl).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    // ignore
  }

  if (sourceHost && title.toLowerCase() === sourceHost) return false
  if (/^medium$/i.test(title)) return false

  try {
    const source = new URL(sourceUrl)
    const art = new URL(article.url)
    const sourcePath = source.pathname.replace(/\/$/, '') || '/'
    const artPath = art.pathname.replace(/\/$/, '') || '/'
    const sameHost =
      source.hostname.replace(/^www\./, '').toLowerCase() ===
      art.hostname.replace(/^www\./, '').toLowerCase()

    if (sameHost && (artPath === sourcePath || artPath === '/')) {
      return false
    }
  } catch {
    // ignore bad URLs
  }

  return true
}

export const filterQualityArticles = (
  articles: NormalizedArticle[],
  sourceUrl: string,
): NormalizedArticle[] => articles.filter((article) => isQualityArticle(article, sourceUrl))
