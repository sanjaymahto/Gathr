import * as cheerio from 'cheerio'
import type { NormalizedArticle } from '@gathr/shared'
import { ArticleExtractorService } from '../SourceDetectorService'
import { mapWithConcurrency } from './concurrency'

const FETCH_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml',
  'Accept-Language': 'en-US,en;q=0.9',
}

/** Path patterns that usually indicate an article on newsletter platforms */
const ARTICLE_PATH_PATTERNS = [
  /^\/p\//i,
  /^\/posts?\//i,
  /^\/article\//i,
  /^\/essays?\//i,
  /^\/blog\//i,
  /^\/\d{4}\/\d{2}\//i,
  // Every.to columns: /chain-of-thought/..., /vibe-check/..., etc.
  /^\/[a-z0-9-]+\/[a-z0-9-]+/i,
]

const SKIP_PATH_PATTERNS = [
  /^\/(about|pricing|login|signup|subscribe|account|settings|privacy|terms|careers|jobs|tags?|topics?|authors?|search|feed|rss|cdn-cgi)/i,
  /^\/tag\//i,
  /^\/topic\//i,
  /^\/author\//i,
]

const ENRICH_CONCURRENCY = 4

export class ListingScraperService {
  private extractor = new ArticleExtractorService()

  async scrapeListing(url: string, limit = 20): Promise<NormalizedArticle[]> {
    try {
      const response = await fetch(url, {
        headers: FETCH_HEADERS,
        redirect: 'follow',
        signal: AbortSignal.timeout(15000),
      })

      if (!response.ok) return []

      const html = await response.text()
      if (!html.trim()) return []

      const articleUrls = this.extractArticleUrls(html, url).slice(0, limit)
      if (articleUrls.length === 0) return []

      const enriched = await mapWithConcurrency(
        articleUrls,
        ENRICH_CONCURRENCY,
        async (articleUrl) => {
          const meta = await this.extractor.extractFromUrl(articleUrl)
          if (meta) {
            return {
              ...meta,
              tags: [
                ...new Set([...(meta.tags ?? []).filter((t) => t !== 'bookmark'), 'listing']),
              ],
            } satisfies NormalizedArticle
          }

          return this.extractor.createFallbackFromUrl(articleUrl)
        },
      )

      return enriched.map((article) => ({
        ...article,
        tags: [...new Set([...(article.tags ?? []).filter((t) => t !== 'bookmark'), 'listing'])],
      }))
    } catch {
      return []
    }
  }

  extractArticleUrls(html: string, baseUrl: string): string[] {
    const $ = cheerio.load(html)
    let sourceHost = ''
    try {
      sourceHost = new URL(baseUrl).hostname.replace(/^www\./, '').toLowerCase()
    } catch {
      return []
    }

    const seen = new Set<string>()
    const urls: string[] = []

    $('a[href]').each((_, el) => {
      const href = $(el).attr('href')?.trim()
      if (!href) return

      let absolute: URL
      try {
        absolute = new URL(href, baseUrl)
      } catch {
        return
      }

      if (absolute.protocol !== 'http:' && absolute.protocol !== 'https:') return

      const host = absolute.hostname.replace(/^www\./, '').toLowerCase()
      // Same site only (allow subdomains of the listing host)
      if (host !== sourceHost && !host.endsWith(`.${sourceHost}`) && !sourceHost.endsWith(`.${host}`)) {
        return
      }

      const path = absolute.pathname
      if (SKIP_PATH_PATTERNS.some((re) => re.test(path))) return
      if (!ARTICLE_PATH_PATTERNS.some((re) => re.test(path))) return

      // Normalize: drop hash/query for dedupe
      absolute.hash = ''
      absolute.search = ''
      const key = absolute.toString().replace(/\/$/, '')
      if (seen.has(key)) return
      seen.add(key)
      urls.push(absolute.toString())
    })

    return urls
  }
}
