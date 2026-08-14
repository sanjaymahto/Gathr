import * as cheerio from 'cheerio'
import type { NormalizedArticle } from '@gathr/shared'
import { ArticleExtractorService } from '../SourceDetectorService'
import { BOT_WALL_TITLE_RE } from './articleQuality'
import { mapWithConcurrency } from './concurrency'

const NOISE_HOST_PATTERNS = [
  /twitter\.com$/i,
  /x\.com$/i,
  /facebook\.com$/i,
  /linkedin\.com$/i,
  /instagram\.com$/i,
  /youtube\.com$/i,
  /youtu\.be$/i,
  /t\.co$/i,
  /bit\.ly$/i,
  /bsky\.app$/i,
  /mailchi\.mp$/i,
  /fonts\.googleapis\.com$/i,
  /google\.com$/i,
  /play\.google\.com$/i,
  /jobs\.ashbyhq\.com$/i,
  /greenhouse\.io$/i,
  /lever\.co$/i,
]

const NOISE_PATH_PATTERNS = [
  /unsubscribe/i,
  /manage[-_]?subscription/i,
  /preferences?/i,
  /email-settings/i,
  /privacy/i,
  /terms/i,
  /cookie/i,
  /share/i,
  /login/i,
  /signup/i,
  /register/i,
  /account/i,
  /billing/i,
]

const MAX_LINKS_PER_ISSUE = 15
const MAX_ISSUES = 3
const ENRICH_CONCURRENCY = 4
const RESOLVE_CONCURRENCY = 5

/** Cooper Press and similar digests wrap outbound URLs in same-host redirects */
const REDIRECT_PATH_PATTERNS = [/^\/link\//i, /^\/r\//i, /^\/redirect\//i, /^\/out\//i]

type RssIssue = {
  title?: string
  link?: string
  content?: string
  contentSnippet?: string
  isoDate?: string
  /** rss-parser may expose content:encoded */
  'content:encoded'?: string
}

export class DigestExpanderService {
  private extractor = new ArticleExtractorService()

  /**
   * Expand digest newsletter issues into outbound article URLs.
   * Uses RSS item HTML when present; otherwise fetches the issue page.
   */
  async expandFromRssItems(
    items: RssIssue[],
    newsletterUrl: string,
    limit = 20,
  ): Promise<NormalizedArticle[]> {
    let sourceHost = ''
    try {
      sourceHost = new URL(newsletterUrl).hostname.replace(/^www\./, '').toLowerCase()
    } catch {
      // ignore
    }

    const candidates: Array<{
      url: string
      anchorText: string
      publishedAt?: Date
      issueTitle?: string
    }> = []
    const seen = new Set<string>()

    for (const item of items.slice(0, MAX_ISSUES)) {
      const publishedAt = item.isoDate ? new Date(item.isoDate) : undefined
      const html = await this.resolveIssueHtml(item)
      if (!html.trim()) continue

      // Also exclude hosts from the issue page URL itself
      let issueHost = sourceHost
      if (item.link) {
        try {
          issueHost = new URL(item.link).hostname.replace(/^www\./, '').toLowerCase()
        } catch {
          // keep sourceHost
        }
      }

      const rawLinks = this.extractOutboundLinks(
        html,
        item.link ?? newsletterUrl,
        issueHost || sourceHost,
        { includeSameHostRedirects: true },
      )

      // Resolve newsletter tracking redirects to final article URLs
      const resolved = await mapWithConcurrency(
        rawLinks,
        RESOLVE_CONCURRENCY,
        async (link) => {
          const finalUrl = await this.resolveRedirectUrl(link.url, issueHost || sourceHost)
          return { url: finalUrl, anchorText: link.anchorText }
        },
      )

      for (const link of resolved) {
        let host = ''
        try {
          host = new URL(link.url).hostname.replace(/^www\./, '').toLowerCase()
        } catch {
          continue
        }

        const blockedHost = issueHost || sourceHost
        if (blockedHost && (host === blockedHost || host.endsWith(`.${blockedHost}`))) continue
        if (NOISE_HOST_PATTERNS.some((re) => re.test(host))) continue

        const dedupeKey = this.stripTracking(new URL(link.url))
        if (seen.has(dedupeKey)) continue
        seen.add(dedupeKey)
        candidates.push({
          url: link.url,
          anchorText: link.anchorText,
          publishedAt,
          issueTitle: item.title,
        })
        if (candidates.length >= limit) break
      }
      if (candidates.length >= limit) break
    }

    const enriched = await mapWithConcurrency(
      candidates.slice(0, limit),
      ENRICH_CONCURRENCY,
      async (candidate) => {
        const meta = await this.extractor.extractFromUrl(candidate.url)
        const botWall = meta?.title && BOT_WALL_TITLE_RE.test(meta.title)

        if (meta && !botWall) {
          const preferAnchor =
            candidate.anchorText.length > 20 &&
            candidate.anchorText.length > meta.title.length * 0.6 &&
            meta.title.length < 25

          return {
            ...meta,
            title: preferAnchor ? candidate.anchorText : meta.title,
            publishedAt: candidate.publishedAt ?? meta.publishedAt,
            tags: [...new Set([...(meta.tags ?? []).filter((t) => t !== 'bookmark'), 'digest'])],
          } satisfies NormalizedArticle
        }

        return {
          title: candidate.anchorText || meta?.title || candidate.url,
          url: candidate.url,
          canonicalUrl: candidate.url,
          excerpt: candidate.issueTitle
            ? `Via ${candidate.issueTitle}`
            : meta?.excerpt,
          publishedAt: candidate.publishedAt,
          tags: ['digest'],
        } satisfies NormalizedArticle
      },
    )

    return enriched
  }

  private async resolveIssueHtml(item: RssIssue): Promise<string> {
    const embedded = item['content:encoded'] ?? item.content ?? ''
    if (embedded.trim().length > 200) return embedded

    const issueUrl = item.link
    if (!issueUrl) return embedded

    try {
      const response = await fetch(issueUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok) return embedded
      const html = await response.text()
      return html.trim() ? html : embedded
    } catch {
      return embedded
    }
  }

  extractOutboundLinks(
    html: string,
    baseUrl: string,
    sourceHost: string,
    options: { includeSameHostRedirects?: boolean } = {},
  ): Array<{ url: string; anchorText: string }> {
    const $ = cheerio.load(html)
    const results: Array<{ url: string; anchorText: string }> = []
    const seen = new Set<string>()

    $('a[href]').each((_, el) => {
      if (results.length >= MAX_LINKS_PER_ISSUE) return false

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
      const isSameHost = Boolean(
        sourceHost && (host === sourceHost || host.endsWith(`.${sourceHost}`)),
      )
      const isRedirectPath = REDIRECT_PATH_PATTERNS.some((re) => re.test(absolute.pathname))

      if (isSameHost) {
        if (!(options.includeSameHostRedirects && isRedirectPath)) return
      } else {
        if (NOISE_HOST_PATTERNS.some((re) => re.test(host))) return
        if (NOISE_PATH_PATTERNS.some((re) => re.test(absolute.pathname))) return

        // Drop bare homepage links (no meaningful path)
        const path = absolute.pathname.replace(/\/$/, '')
        if (!path || path === '') return
      }

      // Strip tracking params for dedupe key, keep original URL for fetch
      const canonical = this.stripTracking(absolute)
      if (seen.has(canonical)) return
      seen.add(canonical)

      const anchorText = $(el).text().replace(/\s+/g, ' ').trim()
      results.push({ url: absolute.toString(), anchorText })
    })

    return results
  }

  /**
   * Follow one redirect hop (or Location header) for newsletter tracking links.
   */
  private async resolveRedirectUrl(url: string, sourceHost: string): Promise<string> {
    let host = ''
    try {
      host = new URL(url).hostname.replace(/^www\./, '').toLowerCase()
    } catch {
      return url
    }

    const isSameHost = Boolean(sourceHost && (host === sourceHost || host.endsWith(`.${sourceHost}`)))
    if (!isSameHost) return url

    try {
      const response = await fetch(url, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        },
        signal: AbortSignal.timeout(10000),
      })

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location')
        if (location) {
          return new URL(location, url).toString()
        }
      }

      // Some trackers return 200 with a meta refresh / JS; fall back to follow
      if (response.status === 200) {
        const followed = await fetch(url, {
          method: 'HEAD',
          redirect: 'follow',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          },
          signal: AbortSignal.timeout(10000),
        })
        if (followed.url && followed.url !== url) return followed.url
      }
    } catch {
      // keep original
    }

    return url
  }

  private stripTracking(url: URL): string {
    const cleaned = new URL(url.toString())
    const drop = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref', 'source']
    for (const key of drop) cleaned.searchParams.delete(key)
    cleaned.hash = ''
    return cleaned.toString()
  }
}
