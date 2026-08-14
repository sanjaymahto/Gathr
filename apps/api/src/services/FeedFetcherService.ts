import Parser from 'rss-parser'
import { ExtractionMode, KnownCategorySlug } from '@gathr/shared'
import { SourceType } from '@prisma/client'
import type { NormalizedArticle } from '@gathr/shared'
import { ArticleExtractorService } from './SourceDetectorService'
import { DigestExpanderService } from './extraction/DigestExpanderService'
import { ListingScraperService } from './extraction/ListingScraperService'

const RSS_USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

const parser = new Parser({
  timeout: 15000,
  headers: { 'User-Agent': RSS_USER_AGENT },
  customFields: {
    item: [
      ['content:encoded', 'content:encoded'],
      ['media:content', 'media:content', { keepArray: true }],
      ['media:thumbnail', 'media:thumbnail', { keepArray: true }],
    ],
  },
})

export class FeedFetcherService {
  private extractor = new ArticleExtractorService()
  private digestExpander = new DigestExpanderService()
  private listingScraper = new ListingScraperService()

  async fetchArticles(
    type: SourceType,
    url: string,
    rssUrl?: string | null,
    limit = 5,
    extractionMode: ExtractionMode = ExtractionMode.DIRECT,
    options: { allowMocks?: boolean } = {},
  ): Promise<NormalizedArticle[]> {
    const allowMocks = options.allowMocks !== false

    if (extractionMode === ExtractionMode.LISTING) {
      const listed = await this.listingScraper.scrapeListing(url, limit)
      if (listed.length > 0) return listed
      // Fall back to RSS if listing is empty but a feed exists
      if (rssUrl) {
        return this.fetchRss(rssUrl, limit)
      }
      return []
    }

    if (extractionMode === ExtractionMode.DIGEST) {
      return this.fetchDigest(rssUrl ?? url, url, limit)
    }

    switch (type) {
      case SourceType.HACKER_NEWS:
        return this.fetchHackerNews(limit, allowMocks)
      case SourceType.ARXIV:
        return this.fetchArxiv(rssUrl ?? 'http://export.arxiv.org/rss/cs.AI', limit)
      case SourceType.GITHUB:
        return allowMocks ? this.fetchGitHubTrendingMock(limit) : []
      case SourceType.REDDIT:
        return allowMocks ? this.fetchRedditMock(url, limit) : []
      case SourceType.RSS:
      case SourceType.NEWSLETTER:
        return this.fetchRss(rssUrl ?? url, limit)
      case SourceType.WEBSITE:
        if (rssUrl) return this.fetchRss(rssUrl, limit)
        {
          const listed = await this.listingScraper.scrapeListing(url, limit)
          if (listed.length > 0) return listed
          return allowMocks ? this.fetchWebsiteMock(url, limit) : []
        }
      default:
        return allowMocks ? this.fetchWebsiteMock(url, limit) : []
    }
  }

  async fetchDigest(
    feedUrl: string,
    newsletterUrl: string,
    limit = 20,
  ): Promise<NormalizedArticle[]> {
    try {
      const feed = await parser.parseURL(feedUrl)
      const items = feed.items ?? []
      if (items.length === 0) return []

      return this.digestExpander.expandFromRssItems(items, newsletterUrl, limit)
    } catch {
      return []
    }
  }

  async fetchRss(feedUrl: string, limit = 5): Promise<NormalizedArticle[]> {
    try {
      const feed = await parser.parseURL(feedUrl)
      return (feed.items ?? [])
        .slice(0, limit)
        .map((item) => this.extractor.normalizeFromRssItem(item))
        .filter((item): item is NormalizedArticle => item !== null)
    } catch {
      return []
    }
  }

  async fetchHackerNews(limit = 5, allowMocks = true): Promise<NormalizedArticle[]> {
    try {
      const response = await fetch(
        'https://hacker-news.firebaseio.com/v0/topstories.json',
        { signal: AbortSignal.timeout(10000) },
      )
      const ids = (await response.json()) as number[]
      const topIds = ids.slice(0, limit)

      const stories = await Promise.all(
        topIds.map(async (id) => {
          const storyResponse = await fetch(
            `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
            { signal: AbortSignal.timeout(10000) },
          )
          return storyResponse.json() as Promise<{
            title?: string
            url?: string
            time?: number
            by?: string
            score?: number
          }>
        }),
      )

      return stories
        .filter((story) => story.title)
        .map((story, index) => ({
          title: story.title!,
          url: story.url ?? `https://news.ycombinator.com/item?id=${topIds[index]}`,
          canonicalUrl: story.url ?? `https://news.ycombinator.com/item?id=${topIds[index]}`,
          publishedAt: story.time ? new Date(story.time * 1000) : undefined,
          author: story.by,
          category: KnownCategorySlug.AI,
          popularityScore: story.score ? Math.min(story.score / 500, 1) : 0.5,
          tags: ['Hacker News'],
        }))
    } catch {
      return allowMocks ? this.fetchWebsiteMock('https://news.ycombinator.com', limit) : []
    }
  }

  async fetchArxiv(rssUrl: string, limit = 5): Promise<NormalizedArticle[]> {
    const articles = await this.fetchRss(rssUrl, limit)
    return articles.map((article) => ({
      ...article,
      category: KnownCategorySlug.PAPERS,
      tags: [...(article.tags ?? []), 'arXiv', 'Paper'],
    }))
  }

  private fetchGitHubTrendingMock(limit: number): NormalizedArticle[] {
    const mockRepos = [
      'openai/codex-cli',
      'vercel/next.js',
      'facebook/react',
      'langchain-ai/langchain',
      'tailwindlabs/tailwindcss',
    ]

    return mockRepos.slice(0, limit).map((repo, index) => ({
      title: `${repo} is trending on GitHub`,
      url: `https://github.com/${repo}`,
      canonicalUrl: `https://github.com/${repo}`,
      excerpt: `Repository ${repo} is gaining traction among developers today.`,
      publishedAt: new Date(Date.now() - index * 3600000),
      category: KnownCategorySlug.BACKEND,
      tags: ['GitHub', 'Open Source'],
      popularityScore: 0.7 + index * 0.05,
    }))
  }

  private fetchRedditMock(url: string, _limit: number): NormalizedArticle[] {
    return [
      {
        title: `Trending discussion from ${url}`,
        url,
        canonicalUrl: url,
        excerpt: 'Community discussion on the latest AI and software engineering topics.',
        publishedAt: new Date(),
        category: KnownCategorySlug.AI,
        tags: ['Reddit'],
        popularityScore: 0.6,
      },
    ]
  }

  private fetchWebsiteMock(url: string, _limit: number): NormalizedArticle[] {
    let hostname = url
    try {
      hostname = new URL(url).hostname
    } catch {
      // keep raw url as fallback label
    }

    return [
      {
        title: `Latest from ${hostname}`,
        url,
        canonicalUrl: url,
        excerpt: 'Preview content from this website source. Connect RSS for richer results.',
        publishedAt: new Date(),
        category: KnownCategorySlug.GENERAL,
        tags: ['Website'],
        popularityScore: 0.4,
      },
    ]
  }
}
