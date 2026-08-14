import { randomUUID } from 'node:crypto'
import type { NormalizedArticle } from '@gathr/shared'
import { prisma } from '../plugins/prisma'
import { levenshteinSimilarity, normalizeUrl } from './errors'

const TITLE_SIMILARITY_THRESHOLD = 0.85
const CLUSTER_LOOKBACK_DAYS = 7

export type ExistingInSource = {
  id: string
  coverImage: string | null
  storyGroupId: string | null
}

export type StoryClusterMate = {
  id: string
  storyGroupId: string | null
  title: string
}

/** Same source already has this URL / canonical URL — skip ingest. */
export const findExistingInSource = async (
  sourceId: string,
  article: NormalizedArticle,
): Promise<ExistingInSource | null> => {
  const canonicalUrl = normalizeUrl(article.canonicalUrl ?? article.url)

  return prisma.article.findFirst({
    where: {
      sourceId,
      OR: [{ url: article.url }, { canonicalUrl }, { url: canonicalUrl }],
    },
    select: { id: true, coverImage: true, storyGroupId: true },
  })
}

/**
 * Find another of this user's articles that cover the same story
 * (same canonical URL or near-identical title recently).
 */
export const findStoryClusterMate = async (
  userId: string,
  sourceId: string,
  article: NormalizedArticle,
): Promise<StoryClusterMate | null> => {
  const canonicalUrl = normalizeUrl(article.canonicalUrl ?? article.url)
  const lookback = new Date(Date.now() - CLUSTER_LOOKBACK_DAYS * 24 * 60 * 60 * 1000)

  const byUrl = await prisma.article.findFirst({
    where: {
      source: { userId },
      sourceId: { not: sourceId },
      OR: [{ canonicalUrl }, { url: canonicalUrl }, { url: article.url }],
    },
    select: { id: true, storyGroupId: true, title: true },
    orderBy: { importanceScore: 'desc' },
  })

  if (byUrl) return byUrl

  const recent = await prisma.article.findMany({
    where: {
      source: { userId },
      sourceId: { not: sourceId },
      OR: [{ publishedAt: { gte: lookback } }, { createdAt: { gte: lookback } }],
    },
    select: { id: true, storyGroupId: true, title: true },
    take: 300,
    orderBy: { createdAt: 'desc' },
  })

  return (
    recent.find(
      (existing) =>
        levenshteinSimilarity(existing.title, article.title) > TITLE_SIMILARITY_THRESHOLD,
    ) ?? null
  )
}

/** Resolve storyGroupId for a new article; may backfill mate's group id. */
export const resolveStoryGroupId = async (
  userId: string,
  sourceId: string,
  article: NormalizedArticle,
): Promise<string> => {
  const mate = await findStoryClusterMate(userId, sourceId, article)

  if (!mate) {
    return randomUUID()
  }

  const storyGroupId = mate.storyGroupId ?? mate.id

  if (!mate.storyGroupId) {
    await prisma.article.update({
      where: { id: mate.id },
      data: { storyGroupId },
    })
  }

  return storyGroupId
}

/** @deprecated Prefer findExistingInSource — kept for any remaining callers. */
export const findExistingArticle = async (
  article: NormalizedArticle,
): Promise<{ id: string; coverImage: string | null } | null> => {
  const canonicalUrl = normalizeUrl(article.canonicalUrl ?? article.url)

  const existingByUrl = await prisma.article.findFirst({
    where: { OR: [{ canonicalUrl }, { url: canonicalUrl }] },
    select: { id: true, coverImage: true },
  })

  if (existingByUrl) return existingByUrl

  const sevenDaysAgo = new Date(Date.now() - CLUSTER_LOOKBACK_DAYS * 24 * 60 * 60 * 1000)

  const recentArticles = await prisma.article.findMany({
    where: {
      OR: [{ publishedAt: { gte: sevenDaysAgo } }, { createdAt: { gte: sevenDaysAgo } }],
    },
    select: { id: true, title: true, coverImage: true },
    take: 200,
  })

  const titleMatch = recentArticles.find(
    (existing) => levenshteinSimilarity(existing.title, article.title) > TITLE_SIMILARITY_THRESHOLD,
  )

  return titleMatch ? { id: titleMatch.id, coverImage: titleMatch.coverImage } : null
}

export const isDuplicateArticle = async (article: NormalizedArticle): Promise<boolean> =>
  Boolean(await findExistingArticle(article))
