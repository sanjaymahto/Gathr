import { ExtractionMode, SourceType } from '@prisma/client'
import { KnownCategorySlug, type ArticleCategory } from '@gathr/shared'
import * as cheerio from 'cheerio'
import type { NormalizedArticle, PreviewArticle } from '@gathr/shared'
import { extractCoverImageFromHtml, extractCoverImageFromRssItem } from '../utils/coverImage'
import { BOT_WALL_TITLE_RE } from './extraction/articleQuality'
import { lookupKnownFeed } from './extraction/knownFeeds'

/** Cloudflare / bot-challenge HTML markers beyond the page title. */
const BOT_WALL_HTML_RE =
  /cf-browser-verification|cf-challenge|challenge-platform|cdn-cgi\/challenge|__cf_chl/i

const DISCOVER_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
const COMMON_FEED_PATHS = ['/feed', '/rss', '/rss.xml', '/atom.xml', '/feed.xml', '/index.xml']

export class SourceDetectorService {
  detectFromUrl(url: string): {
    type: SourceType
    name: string
    rssUrl: string | null
    extractionMode: ExtractionMode
    suggestedCategory: ArticleCategory
  } {
    const known = lookupKnownFeed(url)
    if (known) {
      return {
        type: known.type as SourceType,
        name: known.name,
        rssUrl: known.rssUrl,
        extractionMode: known.extractionMode as ExtractionMode,
        suggestedCategory: known.suggestedCategory,
      }
    }

    const lower = url.toLowerCase()

    if (lower.includes('reddit.com')) {
      return {
        type: SourceType.REDDIT,
        name: 'Reddit',
        rssUrl: `${url.replace(/\/$/, '')}.rss`,
        extractionMode: ExtractionMode.DIRECT,
        suggestedCategory: KnownCategorySlug.AI,
      }
    }

    if (lower.includes('news.ycombinator.com')) {
      return {
        type: SourceType.HACKER_NEWS,
        name: 'Hacker News',
        rssUrl: null,
        extractionMode: ExtractionMode.DIRECT,
        suggestedCategory: KnownCategorySlug.AI,
      }
    }

    if (lower.includes('arxiv.org')) {
      return {
        type: SourceType.ARXIV,
        name: 'arXiv',
        rssUrl: lower.includes('/rss/') ? url : null,
        extractionMode: ExtractionMode.DIRECT,
        suggestedCategory: KnownCategorySlug.PAPERS,
      }
    }

    if (lower.includes('github.com/trending')) {
      return {
        type: SourceType.GITHUB,
        name: 'GitHub Trending',
        rssUrl: null,
        extractionMode: ExtractionMode.DIRECT,
        suggestedCategory: KnownCategorySlug.BACKEND,
      }
    }

    if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
      return {
        type: SourceType.YOUTUBE,
        name: 'YouTube',
        rssUrl: null,
        extractionMode: ExtractionMode.DIRECT,
        suggestedCategory: KnownCategorySlug.AI,
      }
    }

    // Substack-style /feed convention
    if (lower.includes('substack.com') || this.looksLikeNewsletterHost(lower)) {
      try {
        const parsed = new URL(url)
        return {
          type: SourceType.NEWSLETTER,
          name: this.extractDomainName(url),
          rssUrl: `${parsed.origin}/feed`,
          extractionMode: ExtractionMode.DIRECT,
          suggestedCategory: KnownCategorySlug.GENERAL,
        }
      } catch {
        // fall through
      }
    }

    // Medium profile/publication → author/publication RSS (HTML is Cloudflare-blocked)
    const mediumRss = this.mediumFeedUrl(url)
    if (mediumRss) {
      return {
        type: SourceType.RSS,
        name: this.mediumSourceName(url),
        rssUrl: mediumRss,
        extractionMode: ExtractionMode.DIRECT,
        suggestedCategory: KnownCategorySlug.GENERAL,
      }
    }

    return {
      type: SourceType.WEBSITE,
      name: this.extractDomainName(url),
      rssUrl: null,
      extractionMode: ExtractionMode.DIRECT,
      suggestedCategory: KnownCategorySlug.GENERAL,
    }
  }

  /** https://medium.com/@user[/...] or /feed/@user → https://medium.com/feed/@user */
  private mediumFeedUrl(url: string): string | null {
    try {
      const parsed = new URL(url)
      const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
      if (host !== 'medium.com') return null

      const path = parsed.pathname.replace(/\/$/, '')
      const feedUser = path.match(/^\/feed\/(@[^/]+)$/i)
      if (feedUser) return `${parsed.origin}/feed/${feedUser[1]}`

      const profile = path.match(/^\/(@[^/]+)(?:\/.*)?$/i)
      if (profile) return `${parsed.origin}/feed/${profile[1]}`

      // Publication: medium.com/<slug> (not reserved paths)
      const publication = path.match(/^\/([a-z0-9][a-z0-9-]*)(?:\/.*)?$/i)
      const reserved = new Set([
        'feed',
        'tag',
        'tags',
        'search',
        'sitemap',
        'me',
        'new-story',
        'm',
        'p',
        'plans',
        'membership',
      ])
      if (publication && !reserved.has(publication[1]!.toLowerCase())) {
        return `${parsed.origin}/feed/${publication[1]}`
      }

      return null
    } catch {
      return null
    }
  }

  private mediumSourceName(url: string): string {
    try {
      const parsed = new URL(url)
      const path = parsed.pathname.replace(/\/$/, '')
      const user = path.match(/(@[^/]+)/i)?.[1]
      if (user) return `Medium ${user}`
      const slug = path.split('/').filter(Boolean)[0]
      if (slug && slug.toLowerCase() !== 'feed') return `Medium ${slug}`
    } catch {
      // fall through
    }
    return 'Medium'
  }

  async discoverRss(url: string): Promise<string | null> {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': DISCOVER_USER_AGENT },
        signal: AbortSignal.timeout(10000),
      })

      if (!response.ok) {
        return this.probeCommonFeedPaths(url)
      }

      const contentType = response.headers.get('content-type') ?? ''
      if (
        contentType.includes('xml') ||
        contentType.includes('atom') ||
        contentType.includes('rss') ||
        url.endsWith('.rss') ||
        url.endsWith('.xml') ||
        url.endsWith('/feed')
      ) {
        return url
      }

      const html = await response.text()
      const $ = cheerio.load(html)

      const alternate =
        $('link[type="application/rss+xml"]').attr('href') ??
        $('link[type="application/atom+xml"]').attr('href') ??
        $('link[rel="alternate"][type*="rss"]').attr('href') ??
        $('link[rel="alternate"][type*="atom"]').attr('href')

      if (alternate) {
        return new URL(alternate, url).toString()
      }

      return this.probeCommonFeedPaths(url)
    } catch {
      return this.probeCommonFeedPaths(url)
    }
  }

  private async probeCommonFeedPaths(url: string): Promise<string | null> {
    let origin: string
    try {
      origin = new URL(url).origin
    } catch {
      return null
    }

    for (const path of COMMON_FEED_PATHS) {
      const candidate = `${origin}${path}`
      try {
        const response = await fetch(candidate, {
          headers: { 'User-Agent': DISCOVER_USER_AGENT },
          method: 'GET',
          signal: AbortSignal.timeout(8000),
        })
        if (!response.ok) continue

        const contentType = response.headers.get('content-type') ?? ''
        if (
          contentType.includes('xml') ||
          contentType.includes('rss') ||
          contentType.includes('atom') ||
          contentType.includes('text/plain')
        ) {
          const body = await response.text()
          if (
            body.includes('<rss') ||
            body.includes('<feed') ||
            body.includes('<channel') ||
            body.includes('xmlns:atom')
          ) {
            return candidate
          }
        }
      } catch {
        // try next path
      }
    }

    return null
  }

  private looksLikeNewsletterHost(lowerUrl: string): boolean {
    return (
      lowerUrl.includes('.beehiiv.com') ||
      lowerUrl.includes('newsletter.') ||
      lowerUrl.includes('.substack.com')
    )
  }

  private extractDomainName(url: string): string {
    try {
      const hostname = new URL(url).hostname.replace('www.', '')
      const name = hostname.split('.')[0]
      return name.charAt(0).toUpperCase() + name.slice(1)
    } catch {
      return 'Custom Source'
    }
  }
}

export class ArticleExtractorService {
  normalizeFromRssItem(item: {
    title?: string
    link?: string
    contentSnippet?: string
    content?: string
    'content:encoded'?: string
    isoDate?: string
    creator?: string
    categories?: string[]
    enclosure?: { url?: string; type?: string }
    'media:content'?: unknown
    'media:thumbnail'?: unknown
    itunes?: { image?: string }
  }): NormalizedArticle | null {
    if (!item.title || !item.link) return null

    const htmlContent = item['content:encoded'] ?? item.content
    const coverImage = extractCoverImageFromRssItem({
      link: item.link,
      content: item.content,
      'content:encoded': item['content:encoded'],
      enclosure: item.enclosure,
      'media:content': item['media:content'] as never,
      'media:thumbnail': item['media:thumbnail'] as never,
      itunes: item.itunes,
    })

    return {
      title: item.title.trim(),
      url: item.link,
      canonicalUrl: item.link,
      excerpt: item.contentSnippet ?? htmlContent?.replace(/<[^>]+>/g, '').slice(0, 300),
      content: htmlContent,
      coverImage: coverImage ?? undefined,
      publishedAt: item.isoDate ? new Date(item.isoDate) : undefined,
      author: item.creator,
      tags: item.categories ?? [],
    }
  }

  toPreview(article: NormalizedArticle): PreviewArticle {
    return {
      title: article.title,
      url: article.url,
      publishedAt: article.publishedAt?.toISOString() ?? null,
      excerpt: article.excerpt ?? null,
    }
  }

  async extractFromUrl(url: string): Promise<NormalizedArticle | null> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(15000),
      })

      const contentType = response.headers.get('content-type') ?? ''
      if (!response.ok && !contentType.includes('text/html')) return null

      const html = await response.text()
      if (!html.trim()) return null

      // Server-side fetch often hits Cloudflare/bot walls; treat as scrape failure
      // so callers (e.g. bookmarks) can fall back to a URL-derived title.
      if (BOT_WALL_HTML_RE.test(html)) return null

      const $ = cheerio.load(html)

      const ogTitle = $('meta[property="og:title"]').attr('content')
      const twitterTitle = $('meta[name="twitter:title"]').attr('content')
      const ogDescription = $('meta[property="og:description"]').attr('content')
      const metaDescription = $('meta[name="description"]').attr('content')
      const ogImage =
        $('meta[property="og:image"]').attr('content') ??
        $('meta[property="og:image:url"]').attr('content') ??
        $('meta[name="twitter:image"]').attr('content') ??
        $('meta[name="twitter:image:src"]').attr('content')
      const titleTag = $('title').text()
      const h1 = $('h1').first().text()
      const author =
        $('meta[name="author"]').attr('content') ??
        $('meta[property="article:author"]').attr('content')
      const canonicalLink = $('link[rel="canonical"]').attr('href')

      const title = (ogTitle ?? twitterTitle ?? titleTag ?? h1)?.trim()
      if (!title || BOT_WALL_TITLE_RE.test(title)) return null

      const excerpt = (ogDescription ?? metaDescription)?.trim()
      const resolvedUrl = canonicalLink ? new URL(canonicalLink, url).toString() : url

      let coverImage: string | undefined
      if (ogImage?.trim()) {
        try {
          coverImage = new URL(ogImage.trim(), url).toString()
        } catch {
          coverImage = undefined
        }
      }
      coverImage = coverImage ?? extractCoverImageFromHtml(html, url) ?? undefined

      return {
        title,
        url: resolvedUrl,
        canonicalUrl: resolvedUrl,
        excerpt: excerpt?.slice(0, 500),
        coverImage,
        publishedAt: new Date(),
        author: author?.trim(),
        tags: ['bookmark'],
      }
    } catch {
      return null
    }
  }

  createFallbackFromUrl(url: string): NormalizedArticle {
    try {
      const parsed = new URL(url)
      const pathSegment = parsed.pathname
        .replace(/\/$/, '')
        .split('/')
        .filter(Boolean)
        .pop()

      const title = pathSegment
        ? decodeURIComponent(pathSegment)
            .replace(/[-_+]/g, ' ')
            .replace(/\.(html?|php|aspx)$/i, '')
        : parsed.hostname.replace(/^www\./, '')

      return {
        title: title || url,
        url,
        canonicalUrl: url,
        excerpt: parsed.hostname.replace(/^www\./, ''),
        publishedAt: new Date(),
        tags: ['bookmark'],
      }
    } catch {
      return {
        title: url,
        url,
        canonicalUrl: url,
        publishedAt: new Date(),
        tags: ['bookmark'],
      }
    }
  }
}
