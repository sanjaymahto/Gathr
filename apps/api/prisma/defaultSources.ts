import { ExtractionMode, SourceStatus, SourceType } from '@prisma/client'
import { KnownCategorySlug } from '@gathr/shared'

export type DefaultSource = {
  name: string
  type: SourceType
  url: string
  rssUrl: string | null
  category: string
  fetchFrequency: number
  extractionMode?: ExtractionMode
  status?: SourceStatus
  tags: string[]
}

export const DEFAULT_SOURCES: DefaultSource[] = [
  // Tech News — digests expand outbound article links
  {
    name: 'TLDR Tech',
    type: SourceType.NEWSLETTER,
    url: 'https://tldr.tech',
    rssUrl: 'https://tldr.tech/api/rss/tech',
    category: KnownCategorySlug.GENERAL,
    fetchFrequency: 60,
    extractionMode: ExtractionMode.DIGEST,
    tags: ['Tech News', 'TLDR'],
  },
  {
    name: 'TLDR AI',
    type: SourceType.NEWSLETTER,
    url: 'https://tldr.tech/ai',
    rssUrl: 'https://tldr.tech/api/rss/ai',
    category: KnownCategorySlug.AI,
    fetchFrequency: 60,
    extractionMode: ExtractionMode.DIGEST,
    tags: ['Tech News', 'TLDR', 'AI'],
  },
  {
    name: 'Console.dev',
    type: SourceType.NEWSLETTER,
    url: 'https://console.dev',
    rssUrl: 'https://console.dev/rss.xml',
    category: KnownCategorySlug.GENERAL,
    fetchFrequency: 120,
    extractionMode: ExtractionMode.DIGEST,
    tags: ['Tech News', 'Dev Tools'],
  },
  {
    name: 'JavaScript Weekly',
    type: SourceType.NEWSLETTER,
    url: 'https://javascriptweekly.com',
    rssUrl: 'https://javascriptweekly.com/rss',
    category: KnownCategorySlug.FRONTEND,
    fetchFrequency: 1440,
    extractionMode: ExtractionMode.DIGEST,
    tags: ['Tech News', 'JavaScript', 'Frontend'],
  },
  {
    name: 'LeadDev',
    type: SourceType.RSS,
    url: 'https://leaddev.com',
    rssUrl: 'https://leaddev.com/feed',
    category: KnownCategorySlug.ARCHITECTURE,
    fetchFrequency: 360,
    extractionMode: ExtractionMode.DIRECT,
    tags: ['Tech News', 'Engineering'],
  },
  {
    name: 'The Pragmatic Engineer',
    type: SourceType.NEWSLETTER,
    url: 'https://newsletter.pragmaticengineer.com',
    rssUrl: 'https://newsletter.pragmaticengineer.com/feed',
    category: KnownCategorySlug.STARTUPS,
    fetchFrequency: 360,
    extractionMode: ExtractionMode.DIRECT,
    tags: ['Tech News', 'Startups', 'Engineering'],
  },

  // Technical articles
  {
    name: 'Better Dev',
    type: SourceType.NEWSLETTER,
    url: 'https://betterdev.link',
    rssUrl: 'https://betterdev.link/rss.xml',
    category: KnownCategorySlug.SYSTEM_DESIGN,
    fetchFrequency: 1440,
    extractionMode: ExtractionMode.DIGEST,
    tags: ['Technical', 'Deep Dive'],
  },
  {
    name: 'ByteByteGo',
    type: SourceType.NEWSLETTER,
    url: 'https://blog.bytebytego.com',
    rssUrl: 'https://blog.bytebytego.com/feed',
    category: KnownCategorySlug.SYSTEM_DESIGN,
    fetchFrequency: 360,
    extractionMode: ExtractionMode.DIRECT,
    tags: ['Technical', 'System Design'],
  },
  {
    name: "Engineer's Codex",
    type: SourceType.NEWSLETTER,
    url: 'https://read.engineerscodex.com',
    rssUrl: 'https://read.engineerscodex.com/feed',
    category: KnownCategorySlug.SYSTEM_DESIGN,
    fetchFrequency: 1440,
    extractionMode: ExtractionMode.DIRECT,
    tags: ['Technical', 'Case Study'],
  },

  // Engineering Leadership
  {
    name: 'Leadership in Tech',
    type: SourceType.NEWSLETTER,
    url: 'https://leadershipintech.com',
    rssUrl: 'https://newsletter.leadershipintech.com/feed',
    category: KnownCategorySlug.ARCHITECTURE,
    fetchFrequency: 360,
    extractionMode: ExtractionMode.DIGEST,
    tags: ['Leadership', 'Management'],
  },
  {
    name: 'The Engineering Manager',
    type: SourceType.NEWSLETTER,
    url: 'https://theengineeringmanager.substack.com',
    rssUrl: 'https://theengineeringmanager.substack.com/feed',
    category: KnownCategorySlug.ARCHITECTURE,
    fetchFrequency: 360,
    extractionMode: ExtractionMode.DIRECT,
    tags: ['Leadership', 'Management'],
  },
  {
    name: 'Refactoring',
    type: SourceType.NEWSLETTER,
    url: 'https://refactoring.fm',
    rssUrl: 'https://refactoring.fm/feed',
    category: KnownCategorySlug.ARCHITECTURE,
    fetchFrequency: 360,
    extractionMode: ExtractionMode.DIRECT,
    tags: ['Leadership', 'AI Era'],
  },
  {
    name: 'Engineering Leadership',
    type: SourceType.NEWSLETTER,
    url: 'https://newsletter.eng-leadership.com',
    rssUrl: 'https://newsletter.eng-leadership.com/feed',
    category: KnownCategorySlug.ARCHITECTURE,
    fetchFrequency: 360,
    extractionMode: ExtractionMode.DIRECT,
    tags: ['Leadership', 'Management'],
  },

  // Product
  {
    name: "Lenny's Newsletter",
    type: SourceType.NEWSLETTER,
    url: 'https://www.lennysnewsletter.com',
    rssUrl: 'https://www.lennysnewsletter.com/feed',
    category: KnownCategorySlug.GENERAL,
    fetchFrequency: 360,
    extractionMode: ExtractionMode.DIRECT,
    tags: ['Product', 'Startups'],
  },

  // No reliable public RSS — scrape listing pages
  {
    name: 'Every',
    type: SourceType.WEBSITE,
    url: 'https://every.to',
    rssUrl: 'https://every.to/feed',
    category: KnownCategorySlug.AI,
    fetchFrequency: 360,
    extractionMode: ExtractionMode.LISTING,
    status: SourceStatus.ACTIVE,
    tags: ['Tech News', 'AI'],
  },
  {
    name: 'This Week in Startups',
    type: SourceType.WEBSITE,
    url: 'https://thisweekinstartups.beehiiv.com',
    rssUrl: null,
    category: KnownCategorySlug.STARTUPS,
    fetchFrequency: 360,
    extractionMode: ExtractionMode.LISTING,
    status: SourceStatus.ACTIVE,
    tags: ['Tech News', 'Startups', 'Funding'],
  },
]
