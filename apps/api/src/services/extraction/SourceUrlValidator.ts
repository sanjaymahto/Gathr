import {
  ExtractionMode,
  SourceType,
  SourceValidationCode,
  type SourcePreviewResponse,
} from '@gathr/shared'
import { ExtractionMode as PrismaExtractionMode, SourceType as PrismaSourceType } from '@prisma/client'
import { ArticleExtractorService, SourceDetectorService } from '../SourceDetectorService'
import { FeedFetcherService } from '../FeedFetcherService'
import { BOT_WALL_TITLE_RE, filterQualityArticles } from './articleQuality'
import { lookupKnownFeed } from './knownFeeds'

const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

const VALIDATION_MESSAGES: Record<SourceValidationCode, string | null> = {
  [SourceValidationCode.OK]: null,
  [SourceValidationCode.INVALID_URL]: 'Please enter a valid URL including https://',
  [SourceValidationCode.BLOCKED]:
    'This site blocks automated access. Try a public RSS URL if they publish one.',
  [SourceValidationCode.NO_FEED]:
    'No RSS/Atom feed found and we couldn’t scrape an article list.',
  [SourceValidationCode.NEEDS_RSS]:
    'No public RSS/Atom feed found. Paste a direct feed URL (often ending in /feed or /rss.xml), or use a blog/newsletter that publishes one.',
  [SourceValidationCode.EMPTY_FEED]:
    'We found a feed, but it has no articles right now.',
  [SourceValidationCode.NO_ARTICLES]:
    'Could not fetch articles from this source. Try a direct RSS URL.',
  [SourceValidationCode.JUNK_ONLY]:
    'We reached the site, but didn’t find real article links.',
}

const PLATFORM_TYPES_WITHOUT_RSS = new Set<PrismaSourceType>([
  PrismaSourceType.HACKER_NEWS,
  PrismaSourceType.ARXIV,
])

const emptyPreview = (
  url: string,
  code: SourceValidationCode,
  overrides?: Partial<SourcePreviewResponse>,
): SourcePreviewResponse => ({
  detectedType: SourceType.WEBSITE,
  name: 'Invalid URL',
  url,
  rssUrl: null,
  extractionMode: ExtractionMode.DIRECT,
  suggestedCategory: 'GENERAL',
  isValid: false,
  validationCode: code,
  validationMessage: VALIDATION_MESSAGES[code],
  previewArticles: [],
  ...overrides,
})

/**
 * Market-aligned source probe (Feedly/Inoreader style):
 * - Prefer RSS / Atom / known digest feeds
 * - Allow curated known LISTING sources only
 * - Do NOT accept arbitrary homepage scrapes (google.com, storefronts, etc.)
 */
export class SourceUrlValidator {
  private detector = new SourceDetectorService()
  private fetcher = new FeedFetcherService()
  private extractor = new ArticleExtractorService()

  async validate(url: string): Promise<SourcePreviewResponse> {
    let parsedUrl: URL
    try {
      parsedUrl = new URL(url)
    } catch {
      return emptyPreview(url, SourceValidationCode.INVALID_URL)
    }

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      return emptyPreview(url, SourceValidationCode.INVALID_URL)
    }

    const sourceUrl = parsedUrl.toString()
    const known = lookupKnownFeed(sourceUrl)
    const detected = this.detector.detectFromUrl(sourceUrl)
    let rssUrl = detected.rssUrl
    let extractionMode =
      detected.extractionMode as (typeof ExtractionMode)[keyof typeof ExtractionMode]

    const isKnownListing =
      known?.extractionMode === ExtractionMode.LISTING ||
      (detected.extractionMode === PrismaExtractionMode.LISTING && Boolean(known))

    if (
      !rssUrl &&
      detected.type === PrismaSourceType.WEBSITE &&
      extractionMode !== ExtractionMode.LISTING
    ) {
      rssUrl = await this.detector.discoverRss(sourceUrl)
    }

    // Unknown sites without RSS used to fall back to LISTING (false positives).
    // Market-aligned: only LISTING for curated known feeds.
    if (
      !rssUrl &&
      extractionMode === ExtractionMode.DIRECT &&
      detected.type === PrismaSourceType.WEBSITE
    ) {
      if (isKnownListing) {
        extractionMode = ExtractionMode.LISTING
      }
    }

    const effectiveType: (typeof SourceType)[keyof typeof SourceType] =
      rssUrl && detected.type === PrismaSourceType.WEBSITE
        ? SourceType.RSS
        : (detected.type as (typeof SourceType)[keyof typeof SourceType])

    const meta = {
      detectedType: effectiveType,
      name: detected.name,
      rssUrl,
      extractionMode,
      suggestedCategory: detected.suggestedCategory,
    }

    const hasFeedOrPlatform =
      Boolean(rssUrl) ||
      extractionMode === ExtractionMode.DIGEST ||
      isKnownListing ||
      PLATFORM_TYPES_WITHOUT_RSS.has(detected.type) ||
      detected.type === PrismaSourceType.RSS ||
      detected.type === PrismaSourceType.NEWSLETTER

    // No RSS and not a known listing/platform → stop early (don't scrape storefronts)
    if (!hasFeedOrPlatform) {
      const blocked = await this.looksBlocked(sourceUrl)
      if (blocked) {
        return emptyPreview(sourceUrl, SourceValidationCode.BLOCKED, meta)
      }
      return emptyPreview(sourceUrl, SourceValidationCode.NEEDS_RSS, meta)
    }

    const fetchType =
      effectiveType === SourceType.RSS ? PrismaSourceType.RSS : detected.type

    const limit = extractionMode === ExtractionMode.DIGEST ? 10 : 5

    let rawArticles = await this.fetcher.fetchArticles(
      fetchType,
      sourceUrl,
      rssUrl,
      limit,
      extractionMode as PrismaExtractionMode,
      { allowMocks: false },
    )

    if (
      rawArticles.length === 0 &&
      extractionMode === ExtractionMode.LISTING &&
      rssUrl
    ) {
      rawArticles = await this.fetcher.fetchArticles(
        PrismaSourceType.RSS,
        sourceUrl,
        rssUrl,
        5,
        PrismaExtractionMode.DIRECT,
        { allowMocks: false },
      )
      if (rawArticles.length > 0) {
        extractionMode = ExtractionMode.DIRECT
        meta.extractionMode = extractionMode
      }
    }

    const qualityArticles = filterQualityArticles(rawArticles, sourceUrl)

    if (qualityArticles.length > 0) {
      // Guard: never accept opportunistic LISTING on unknown sites
      if (extractionMode === ExtractionMode.LISTING && !isKnownListing && !rssUrl) {
        return emptyPreview(sourceUrl, SourceValidationCode.NEEDS_RSS, meta)
      }

      return {
        ...meta,
        url: sourceUrl,
        isValid: true,
        validationCode: SourceValidationCode.OK,
        validationMessage: null,
        previewArticles: qualityArticles.map((article) => this.extractor.toPreview(article)),
      }
    }

    if (rawArticles.length > 0) {
      return emptyPreview(sourceUrl, SourceValidationCode.JUNK_ONLY, meta)
    }

    const blocked = await this.looksBlocked(sourceUrl)
    if (blocked) {
      return emptyPreview(sourceUrl, SourceValidationCode.BLOCKED, meta)
    }

    if (rssUrl) {
      return emptyPreview(sourceUrl, SourceValidationCode.EMPTY_FEED, meta)
    }

    if (isKnownListing) {
      return emptyPreview(sourceUrl, SourceValidationCode.NO_ARTICLES, meta)
    }

    return emptyPreview(sourceUrl, SourceValidationCode.NEEDS_RSS, meta)
  }

  private async looksBlocked(url: string): Promise<boolean> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': BROWSER_UA,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(10000),
      })

      const contentType = response.headers.get('content-type') ?? ''
      if (response.status === 403 || response.status === 503) {
        const body = await response.text().catch(() => '')
        if (
          BOT_WALL_TITLE_RE.test(body) ||
          /cf-browser-verification|challenge-platform|attention required/i.test(body)
        ) {
          return true
        }
        if (contentType.includes('text/html') || contentType.includes('text/plain')) {
          return true
        }
      }

      if (!contentType.includes('text/html')) return false

      const html = await response.text()
      const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i)
      const title = titleMatch?.[1]?.trim() ?? ''
      if (BOT_WALL_TITLE_RE.test(title) || BOT_WALL_TITLE_RE.test(html.slice(0, 4000))) {
        return true
      }

      return false
    } catch {
      return false
    }
  }
}
