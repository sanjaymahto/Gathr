import { SourceType } from '@prisma/client'
import {
  KnownCategorySlug,
  SOURCE_BOOST_MULTIPLIER,
  resolveFeedCategoriesFromInterests,
  type NormalizedArticle,
} from '@gathr/shared'
import { prisma } from '../plugins/prisma'
import { behaviorService } from './BehaviorService'

/**
 * Generic source-quality classes used for ranking.
 * Concrete SourceTypes (HN, arXiv, RSS, …) map into one of these;
 * new platforms only need a class assignment, not a bespoke score.
 */
export const SourceQualityClass = {
  RESEARCH: 'RESEARCH',
  COMMUNITY: 'COMMUNITY',
  CODE: 'CODE',
  CURATED: 'CURATED',
  MEDIA: 'MEDIA',
  WEB: 'WEB',
  PERSONAL: 'PERSONAL',
} as const

export type SourceQualityClass = (typeof SourceQualityClass)[keyof typeof SourceQualityClass]

const SOURCE_TYPE_TO_QUALITY_CLASS: Record<SourceType, SourceQualityClass> = {
  ARXIV: SourceQualityClass.RESEARCH,
  HACKER_NEWS: SourceQualityClass.COMMUNITY,
  REDDIT: SourceQualityClass.COMMUNITY,
  GITHUB: SourceQualityClass.CODE,
  RSS: SourceQualityClass.CURATED,
  NEWSLETTER: SourceQualityClass.CURATED,
  YOUTUBE: SourceQualityClass.MEDIA,
  WEBSITE: SourceQualityClass.WEB,
  MANUAL: SourceQualityClass.PERSONAL,
}

const QUALITY_CLASS_SCORES: Record<SourceQualityClass, number> = {
  RESEARCH: 0.9,
  COMMUNITY: 0.85,
  CODE: 0.8,
  CURATED: 0.75,
  MEDIA: 0.65,
  WEB: 0.6,
  PERSONAL: 0.5,
}

export class RankingService {
  getQualityClass(sourceType: SourceType): SourceQualityClass {
    return SOURCE_TYPE_TO_QUALITY_CLASS[sourceType] ?? SourceQualityClass.WEB
  }

  getSourceQualityScore(sourceType: SourceType): number {
    return QUALITY_CLASS_SCORES[this.getQualityClass(sourceType)]
  }

  private getFreshnessScore(publishedAt?: Date | null): number {
    if (!publishedAt) return 0.3
    const hoursAgo = (Date.now() - publishedAt.getTime()) / (1000 * 60 * 60)
    return Math.exp(-hoursAgo / 48)
  }

  /**
   * Maps onboarding interests → feed categories, then scores the article.
   * Direct category match = 1.0, tag overlap = 0.85, else 0.25.
   */
  getUserInterestScore(
    category: string,
    tags: string[] | undefined,
    interested: string[],
  ): number {
    if (interested.length === 0) return 0.5

    const feedCategories = new Set(resolveFeedCategoriesFromInterests(interested))
    const interestSet = new Set(interested)

    if (feedCategories.has(category) || interestSet.has(category)) return 1

    const tagList = tags ?? []
    if (tagList.some((tag) => interestSet.has(tag) || feedCategories.has(tag))) {
      return 0.85
    }

    return 0.25
  }

  calculateScore(params: {
    publishedAt?: Date | null
    sourceType: SourceType
    category: string
    tags?: string[]
    popularityScore?: number
    interestedCategories?: string[]
    boost?: number
    sourceId?: string
    sourceAffinity?: Map<string, number>
    categoryAffinity?: Map<string, number>
    hourBoost?: number
  }): number {
    const freshnessScore = this.getFreshnessScore(params.publishedAt)
    const sourceQualityScore = this.getSourceQualityScore(params.sourceType)
    const popularityScore = params.popularityScore ?? 0.5
    const userInterestScore = this.getUserInterestScore(
      params.category,
      params.tags,
      params.interestedCategories ?? [],
    )

    const sourceAffinityScore = params.sourceId
      ? (params.sourceAffinity?.get(params.sourceId) ?? 0.35)
      : 0.35
    const categoryAffinityScore = params.categoryAffinity?.get(params.category) ?? 0.35
    const behaviorScore =
      sourceAffinityScore * 0.55 + categoryAffinityScore * 0.35 + (params.hourBoost ?? 0) * 0.1

    // Blend classic ranking with learned behavior (behavior weight grows with signal)
    const hasBehavior =
      (params.sourceAffinity?.size ?? 0) > 0 || (params.categoryAffinity?.size ?? 0) > 0

    const base = hasBehavior
      ? freshnessScore * 0.25 +
        sourceQualityScore * 0.2 +
        popularityScore * 0.15 +
        userInterestScore * 0.2 +
        behaviorScore * 0.2
      : freshnessScore * 0.3 +
        sourceQualityScore * 0.25 +
        popularityScore * 0.2 +
        userInterestScore * 0.25

    const boostMultiplier = (params.boost ?? 0) > 0 ? SOURCE_BOOST_MULTIPLIER : 1
    return Math.min(1, base * boostMultiplier)
  }

  async rankArticle(
    article: NormalizedArticle,
    sourceType: SourceType,
    userId: string,
    boost = 0,
    sourceId?: string,
  ): Promise<number> {
    const [preferences, affinity] = await Promise.all([
      prisma.userPreference.findUnique({ where: { userId } }),
      behaviorService.getAffinityMaps(userId),
    ])

    return this.calculateScore({
      publishedAt: article.publishedAt,
      sourceType,
      category: article.category ?? KnownCategorySlug.GENERAL,
      tags: article.tags,
      popularityScore: article.popularityScore,
      interestedCategories: preferences?.interestedCategories ?? [],
      boost,
      sourceId,
      sourceAffinity: affinity.sourceAffinity,
      categoryAffinity: affinity.categoryAffinity,
      hourBoost: affinity.hourBoost,
    })
  }

  /** Recompute importanceScore for a user's source articles after interests/behavior change. */
  async rerankUserArticles(userId: string): Promise<number> {
    const [preferences, affinity] = await Promise.all([
      prisma.userPreference.findUnique({ where: { userId } }),
      behaviorService.getAffinityMaps(userId),
    ])
    const interestedCategories = preferences?.interestedCategories ?? []

    const articles = await prisma.article.findMany({
      where: { source: { userId } },
      select: {
        id: true,
        publishedAt: true,
        category: true,
        tags: true,
        source: { select: { id: true, type: true, boost: true } },
      },
    })

    if (articles.length === 0) return 0

    const updates = articles.map((article) => {
      const score = this.calculateScore({
        publishedAt: article.publishedAt,
        sourceType: article.source.type,
        category: article.category,
        tags: article.tags,
        interestedCategories,
        boost: article.source.boost,
        sourceId: article.source.id,
        sourceAffinity: affinity.sourceAffinity,
        categoryAffinity: affinity.categoryAffinity,
        hourBoost: affinity.hourBoost,
      })
      return prisma.article.update({
        where: { id: article.id },
        data: { importanceScore: score },
      })
    })

    const chunkSize = 50
    for (let i = 0; i < updates.length; i += chunkSize) {
      await prisma.$transaction(updates.slice(i, i + chunkSize))
    }

    return articles.length
  }
}

export const rankingService = new RankingService()
