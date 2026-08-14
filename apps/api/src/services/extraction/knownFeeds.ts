import {
  ExtractionMode,
  KnownCategorySlug,
  SourceType,
  type ArticleCategory,
} from '@gathr/shared'

export type KnownFeed = {
  /** Hostnames matched after stripping www. */
  hosts: string[]
  /** Optional pathname prefix; when set, only matches if path starts with this */
  pathPrefix?: string
  name: string
  type: SourceType
  rssUrl: string | null
  extractionMode: ExtractionMode
  suggestedCategory: ArticleCategory
}

/**
 * Curated homepage → feed + extraction strategy mapping.
 * Lets users paste a newsletter homepage without hunting for the RSS URL.
 */
export const KNOWN_FEEDS: KnownFeed[] = [
  {
    hosts: ['tldr.tech'],
    pathPrefix: '/ai',
    name: 'TLDR AI',
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://tldr.tech/api/rss/ai',
    extractionMode: ExtractionMode.DIGEST,
    suggestedCategory: KnownCategorySlug.AI,
  },
  {
    hosts: ['tldr.tech'],
    name: 'TLDR Tech',
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://tldr.tech/api/rss/tech',
    extractionMode: ExtractionMode.DIGEST,
    suggestedCategory: KnownCategorySlug.GENERAL,
  },
  {
    hosts: ['console.dev'],
    name: 'Console.dev',
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://console.dev/rss.xml',
    extractionMode: ExtractionMode.DIGEST,
    suggestedCategory: KnownCategorySlug.GENERAL,
  },
  {
    hosts: ['javascriptweekly.com'],
    name: 'JavaScript Weekly',
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://javascriptweekly.com/rss',
    extractionMode: ExtractionMode.DIGEST,
    suggestedCategory: KnownCategorySlug.FRONTEND,
  },
  {
    hosts: ['leaddev.com'],
    name: 'LeadDev',
    type: SourceType.RSS,
    rssUrl: 'https://leaddev.com/feed',
    extractionMode: ExtractionMode.DIRECT,
    suggestedCategory: KnownCategorySlug.ARCHITECTURE,
  },
  {
    hosts: ['newsletter.pragmaticengineer.com'],
    name: 'The Pragmatic Engineer',
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://newsletter.pragmaticengineer.com/feed',
    extractionMode: ExtractionMode.DIRECT,
    suggestedCategory: KnownCategorySlug.STARTUPS,
  },
  {
    hosts: ['betterdev.link'],
    name: 'Better Dev',
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://betterdev.link/rss.xml',
    extractionMode: ExtractionMode.DIGEST,
    suggestedCategory: KnownCategorySlug.SYSTEM_DESIGN,
  },
  {
    hosts: ['blog.bytebytego.com'],
    name: 'ByteByteGo',
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://blog.bytebytego.com/feed',
    extractionMode: ExtractionMode.DIRECT,
    suggestedCategory: KnownCategorySlug.SYSTEM_DESIGN,
  },
  {
    hosts: ['read.engineerscodex.com'],
    name: "Engineer's Codex",
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://read.engineerscodex.com/feed',
    extractionMode: ExtractionMode.DIRECT,
    suggestedCategory: KnownCategorySlug.SYSTEM_DESIGN,
  },
  {
    hosts: ['leadershipintech.com', 'newsletter.leadershipintech.com'],
    name: 'Leadership in Tech',
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://newsletter.leadershipintech.com/feed',
    extractionMode: ExtractionMode.DIGEST,
    suggestedCategory: KnownCategorySlug.ARCHITECTURE,
  },
  {
    hosts: ['theengineeringmanager.substack.com'],
    name: 'The Engineering Manager',
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://theengineeringmanager.substack.com/feed',
    extractionMode: ExtractionMode.DIRECT,
    suggestedCategory: KnownCategorySlug.ARCHITECTURE,
  },
  {
    hosts: ['refactoring.fm'],
    name: 'Refactoring',
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://refactoring.fm/feed',
    extractionMode: ExtractionMode.DIRECT,
    suggestedCategory: KnownCategorySlug.ARCHITECTURE,
  },
  {
    hosts: ['newsletter.eng-leadership.com'],
    name: 'Engineering Leadership',
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://newsletter.eng-leadership.com/feed',
    extractionMode: ExtractionMode.DIRECT,
    suggestedCategory: KnownCategorySlug.ARCHITECTURE,
  },
  {
    hosts: ['lennysnewsletter.com', 'www.lennysnewsletter.com'],
    name: "Lenny's Newsletter",
    type: SourceType.NEWSLETTER,
    rssUrl: 'https://www.lennysnewsletter.com/feed',
    extractionMode: ExtractionMode.DIRECT,
    suggestedCategory: KnownCategorySlug.GENERAL,
  },
  {
    hosts: ['every.to'],
    name: 'Every',
    type: SourceType.WEBSITE,
    rssUrl: 'https://every.to/feed',
    extractionMode: ExtractionMode.LISTING,
    suggestedCategory: KnownCategorySlug.AI,
  },
  {
    hosts: ['thisweekinstartups.beehiiv.com'],
    name: 'This Week in Startups',
    type: SourceType.WEBSITE,
    rssUrl: null,
    extractionMode: ExtractionMode.LISTING,
    suggestedCategory: KnownCategorySlug.STARTUPS,
  },
]

function normalizeHost(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, '')
}

export function lookupKnownFeed(url: string): KnownFeed | null {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return null
  }

  const host = normalizeHost(parsed.hostname)
  const path = parsed.pathname.replace(/\/$/, '') || '/'

  // Prefer more specific pathPrefix matches first
  const withPrefix = KNOWN_FEEDS.filter((feed) => feed.pathPrefix)
  for (const feed of withPrefix) {
    if (!feed.hosts.some((h) => normalizeHost(h) === host)) continue
    if (path === feed.pathPrefix || path.startsWith(`${feed.pathPrefix}/`)) {
      return feed
    }
  }

  for (const feed of KNOWN_FEEDS) {
    if (feed.pathPrefix) continue
    if (feed.hosts.some((h) => normalizeHost(h) === host)) {
      return feed
    }
  }

  return null
}
