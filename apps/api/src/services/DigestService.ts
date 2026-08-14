import { SourceType } from '@prisma/client'
import {
  MY_SPACE_SOURCE_NAME,
  type DailyDigestResponse,
  type DigestArticle,
} from '@gathr/shared'
import { prisma } from '../plugins/prisma'
import { READ_COMPLETE_THRESHOLD } from './ReadProgressService'

const utcDayStart = (date = new Date()) => {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  return day
}

export class DigestService {
  async getTodayDigest(userId: string, limit = 8): Promise<DailyDigestResponse> {
    const date = utcDayStart()
    const existing = await prisma.dailyDigest.findUnique({
      where: { userId_date: { userId, date } },
    })

    if (existing && existing.articleIds.length > 0) {
      const articles = await this.loadArticles(userId, existing.articleIds)
      return {
        date: date.toISOString(),
        generatedAt: existing.createdAt.toISOString(),
        articles,
      }
    }

    const articleIds = await this.pickArticleIds(userId, limit)
    const digest = await prisma.dailyDigest.upsert({
      where: { userId_date: { userId, date } },
      create: { userId, date, articleIds },
      update: { articleIds },
    })

    const articles = await this.loadArticles(userId, articleIds)
    return {
      date: date.toISOString(),
      generatedAt: digest.createdAt.toISOString(),
      articles,
    }
  }

  async generateForAllUsers(limit = 8): Promise<number> {
    const users = await prisma.user.findMany({ select: { id: true } })
    let count = 0
    for (const user of users) {
      await this.getTodayDigest(user.id, limit)
      count += 1
    }
    return count
  }

  private async pickArticleIds(userId: string, limit: number): Promise<string[]> {
    const since = new Date(Date.now() - 36 * 60 * 60 * 1000)

    const candidates = await prisma.article.findMany({
      where: {
        createdAt: { gte: since },
        OR: [
          {
            AND: [
              { source: { userId } },
              {
                NOT: {
                  source: { type: SourceType.MANUAL, name: MY_SPACE_SOURCE_NAME },
                },
              },
            ],
          },
        ],
        AND: [
          {
            NOT: {
              readBy: {
                some: {
                  userId,
                  readProgress: { gte: READ_COMPLETE_THRESHOLD },
                },
              },
            },
          },
          {
            NOT: {
              savedBy: {
                some: {
                  userId,
                  readAt: { not: null },
                },
              },
            },
          },
        ],
      },
      orderBy: { importanceScore: 'desc' },
      take: limit * 3,
      select: { id: true, storyGroupId: true, canonicalUrl: true, importanceScore: true },
    })

    const seen = new Set<string>()
    const ids: string[] = []
    for (const article of candidates) {
      const key = article.storyGroupId ?? article.canonicalUrl ?? article.id
      if (seen.has(key)) continue
      seen.add(key)
      ids.push(article.id)
      if (ids.length >= limit) break
    }

    return ids
  }

  private async loadArticles(userId: string, articleIds: string[]): Promise<DigestArticle[]> {
    if (articleIds.length === 0) return []

    const articles = await prisma.article.findMany({
      where: { id: { in: articleIds } },
      include: {
        source: true,
        summary: true,
        savedBy: { where: { userId }, select: { readAt: true } },
        readBy: { where: { userId }, select: { readProgress: true, openedAt: true } },
      },
    })

    const byId = new Map(articles.map((article) => [article.id, article]))

    return articleIds
      .map((id) => byId.get(id))
      .filter((article): article is NonNullable<typeof article> => Boolean(article))
      .map((article) => {
        const read = article.readBy[0]
        const saved = article.savedBy[0]
        const readProgress = read?.readProgress ?? 0
        return {
          id: article.id,
          title: article.title,
          url: article.url,
          excerpt: article.excerpt,
          coverImage: article.coverImage,
          publishedAt: article.publishedAt?.toISOString() ?? null,
          category: article.category,
          importanceScore: article.importanceScore,
          source: {
            id: article.source.id,
            name: article.source.name,
            type: article.source.type,
          },
          summary: article.summary
            ? {
                summary: article.summary.summary,
                whyItMatters: article.summary.whyItMatters,
              }
            : null,
          isOpened: Boolean(read?.openedAt) || readProgress > 0,
          isRead: Boolean(saved?.readAt) || readProgress >= READ_COMPLETE_THRESHOLD,
        }
      })
  }
}

export const digestService = new DigestService()
