import { UserEventType, type Prisma } from '@prisma/client'
import type {
  BehaviorProfileResponse,
  TrackEventRequest,
} from '@gathr/shared'
import { prisma } from '../plugins/prisma'

const EVENT_WEIGHT: Record<UserEventType, number> = {
  ARTICLE_OPENED: 1,
  ARTICLE_PROGRESS: 1.5,
  ARTICLE_SAVED: 3,
  ARTICLE_UNSAVED: -1,
  ARTICLE_FAVORITED: 4,
  ARTICLE_UNFAVORITED: -2,
  SEARCH: 0.5,
  SOURCE_ADDED: 2,
}

const LOOKBACK_DAYS = 45

type AffinityRow = { sourceId: string; score: number }
type CategoryRow = { category: string; score: number }

export class BehaviorService {
  async track(userId: string, input: TrackEventRequest) {
    const type = input.type as UserEventType

    await prisma.userEvent.create({
      data: {
        userId,
        type,
        articleId: input.articleId,
        sourceId: input.sourceId,
        category: input.category,
        metadata: (input.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    })

    // Refresh profile opportunistically (non-blocking for callers that await)
    void this.refreshProfile(userId).catch(() => undefined)

    return { ok: true }
  }

  async getProfile(userId: string): Promise<BehaviorProfileResponse> {
    const profile = await prisma.userBehaviorProfile.findUnique({ where: { userId } })
    if (!profile) {
      return {
        topSources: [],
        topCategories: [],
        activeHours: Array.from({ length: 24 }, () => 0),
        eventCount: 0,
        updatedAt: null,
      }
    }

    return {
      topSources: (profile.topSources as AffinityRow[]) ?? [],
      topCategories: (profile.topCategories as CategoryRow[]) ?? [],
      activeHours: (profile.activeHours as number[]) ?? Array.from({ length: 24 }, () => 0),
      eventCount: profile.eventCount,
      updatedAt: profile.updatedAt.toISOString(),
    }
  }

  async refreshProfile(userId: string): Promise<BehaviorProfileResponse> {
    const since = new Date(Date.now() - LOOKBACK_DAYS * 24 * 60 * 60 * 1000)
    const events = await prisma.userEvent.findMany({
      where: { userId, createdAt: { gte: since } },
      select: {
        type: true,
        sourceId: true,
        category: true,
        createdAt: true,
        metadata: true,
      },
      take: 2000,
      orderBy: { createdAt: 'desc' },
    })

    // Also fold in read/save/favorite signals for cold-start enrichment
    const [reads, saves, favorites] = await Promise.all([
      prisma.userArticleRead.findMany({
        where: { userId, updatedAt: { gte: since } },
        select: {
          readProgress: true,
          article: { select: { sourceId: true, category: true } },
        },
        take: 500,
      }),
      prisma.savedArticle.findMany({
        where: { userId, createdAt: { gte: since } },
        select: { article: { select: { sourceId: true, category: true } } },
        take: 300,
      }),
      prisma.favoriteArticle.findMany({
        where: { userId, createdAt: { gte: since } },
        select: { article: { select: { sourceId: true, category: true } } },
        take: 300,
      }),
    ])

    const sourceScores = new Map<string, number>()
    const categoryScores = new Map<string, number>()
    const hourScores = Array.from({ length: 24 }, () => 0)

    const bump = (map: Map<string, number>, key: string | null | undefined, weight: number) => {
      if (!key) return
      map.set(key, (map.get(key) ?? 0) + weight)
    }

    for (const event of events) {
      const weight = EVENT_WEIGHT[event.type] ?? 1
      let adjusted = weight
      if (event.type === UserEventType.ARTICLE_PROGRESS) {
        const progress =
          typeof event.metadata === 'object' &&
          event.metadata &&
          'progress' in event.metadata &&
          typeof (event.metadata as { progress: unknown }).progress === 'number'
            ? (event.metadata as { progress: number }).progress
            : 50
        adjusted = weight * (progress / 100)
      }
      bump(sourceScores, event.sourceId, adjusted)
      bump(categoryScores, event.category, adjusted)
      hourScores[event.createdAt.getUTCHours()] += Math.max(adjusted, 0)
    }

    for (const read of reads) {
      const weight = (read.readProgress / 100) * 2
      bump(sourceScores, read.article.sourceId, weight)
      bump(categoryScores, read.article.category, weight)
    }
    for (const saved of saves) {
      bump(sourceScores, saved.article.sourceId, 3)
      bump(categoryScores, saved.article.category, 3)
    }
    for (const favorite of favorites) {
      bump(sourceScores, favorite.article.sourceId, 4)
      bump(categoryScores, favorite.article.category, 4)
    }

    const normalizeMap = (map: Map<string, number>) => {
      const entries = [...map.entries()].sort((a, b) => b[1] - a[1])
      const max = entries[0]?.[1] ?? 0
      if (max <= 0) return [] as Array<{ key: string; score: number }>
      return entries.slice(0, 20).map(([key, score]) => ({ key, score: score / max }))
    }

    const topSources = normalizeMap(sourceScores).map(({ key, score }) => ({
      sourceId: key,
      score,
    }))
    const topCategories = normalizeMap(categoryScores).map(({ key, score }) => ({
      category: key,
      score,
    }))

    const maxHour = Math.max(...hourScores, 0)
    const activeHours = hourScores.map((value) => (maxHour > 0 ? value / maxHour : 0))

    const profile = await prisma.userBehaviorProfile.upsert({
      where: { userId },
      create: {
        userId,
        topSources,
        topCategories,
        activeHours,
        eventCount: events.length,
      },
      update: {
        topSources,
        topCategories,
        activeHours,
        eventCount: events.length,
      },
    })

    return {
      topSources,
      topCategories,
      activeHours,
      eventCount: profile.eventCount,
      updatedAt: profile.updatedAt.toISOString(),
    }
  }

  /** Affinity maps for RankingService (0–1). */
  async getAffinityMaps(userId: string): Promise<{
    sourceAffinity: Map<string, number>
    categoryAffinity: Map<string, number>
    hourBoost: number
  }> {
    let profile = await prisma.userBehaviorProfile.findUnique({ where: { userId } })
    if (!profile || Date.now() - profile.updatedAt.getTime() > 12 * 60 * 60 * 1000) {
      await this.refreshProfile(userId)
      profile = await prisma.userBehaviorProfile.findUnique({ where: { userId } })
    }

    const sourceAffinity = new Map<string, number>()
    const categoryAffinity = new Map<string, number>()

    for (const row of (profile?.topSources as AffinityRow[] | undefined) ?? []) {
      sourceAffinity.set(row.sourceId, row.score)
    }
    for (const row of (profile?.topCategories as CategoryRow[] | undefined) ?? []) {
      categoryAffinity.set(row.category, row.score)
    }

    const hours = (profile?.activeHours as number[] | undefined) ?? []
    const hourBoost = hours[new Date().getUTCHours()] ?? 0

    return { sourceAffinity, categoryAffinity, hourBoost }
  }
}

export const behaviorService = new BehaviorService()
