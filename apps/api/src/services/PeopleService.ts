import { SourceType } from '@prisma/client'
import {
  DEFAULT_PEOPLE_SEARCH_LIMIT,
  DEFAULT_SUGGESTED_WRITERS_LIMIT,
  MAX_PEOPLE_SEARCH_LIMIT,
  MAX_SUGGESTED_WRITERS_LIMIT,
  MIN_PEOPLE_SEARCH_QUERY_LENGTH,
  MY_SPACE_SOURCE_NAME,
  MY_SPACE_TAG,
  normalizeUsername,
  type PeopleResult,
  type PeopleSearchResponse,
  type PeopleSuggestionReason,
  type SuggestedWritersResponse,
} from '@gathr/shared'
import { prisma } from '../plugins/prisma'

const publishedMySpaceWhere = (userId: string) => ({
  publishedAt: { not: null },
  tags: { has: MY_SPACE_TAG },
  source: {
    userId,
    type: SourceType.MANUAL,
    name: MY_SPACE_SOURCE_NAME,
  },
})

type UserRow = {
  id: string
  username: string | null
  name: string | null
  bio: string | null
  avatarUrl: string | null
  _count: {
    followers: number
    following: number
  }
}

export class PeopleService {
  private clampLimit(value: number | undefined, fallback: number, max: number) {
    if (value === undefined || Number.isNaN(value)) return fallback
    return Math.min(Math.max(1, Math.floor(value)), max)
  }

  private scoreSearchMatch(user: UserRow, term: string): number {
    const normalizedTerm = normalizeUsername(term)
    const username = user.username ? normalizeUsername(user.username) : ''
    const name = (user.name ?? '').trim().toLowerCase()
    const bio = (user.bio ?? '').trim().toLowerCase()
    const lowerTerm = term.trim().toLowerCase()

    let score = 0

    if (username === normalizedTerm) score += 1000
    else if (username.startsWith(normalizedTerm)) score += 500
    else if (username.includes(normalizedTerm)) score += 200

    if (name === lowerTerm) score += 400
    else if (name.startsWith(lowerTerm)) score += 250
    else if (name.includes(lowerTerm)) score += 120

    if (bio.includes(lowerTerm)) score += 40

    score += Math.min(user._count.followers, 200)

    return score
  }

  private async getPublishedCounts(userIds: string[]): Promise<Map<string, number>> {
    const counts = new Map<string, number>()
    if (userIds.length === 0) return counts

    await Promise.all(
      userIds.map(async (userId) => {
        const count = await prisma.article.count({
          where: publishedMySpaceWhere(userId),
        })
        counts.set(userId, count)
      }),
    )

    return counts
  }

  private async getFollowingSet(
    viewerId: string,
    targetIds: string[],
  ): Promise<Set<string>> {
    if (targetIds.length === 0) return new Set()

    const rows = await prisma.userFollow.findMany({
      where: {
        followerId: viewerId,
        followingId: { in: targetIds },
      },
      select: { followingId: true },
    })

    return new Set(rows.map((row) => row.followingId))
  }

  private async mapPeopleResults(
    viewerId: string,
    users: UserRow[],
    reasons?: Map<string, PeopleSuggestionReason>,
  ): Promise<PeopleResult[]> {
    const withUsername = users.filter(
      (user): user is UserRow & { username: string } => Boolean(user.username),
    )
    if (withUsername.length === 0) return []

    const ids = withUsername.map((user) => user.id)
    const [publishedCounts, followingSet] = await Promise.all([
      this.getPublishedCounts(ids),
      this.getFollowingSet(viewerId, ids),
    ])

    return withUsername.map((user) => {
      const result: PeopleResult = {
        username: user.username,
        name: user.name,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        followerCount: user._count.followers,
        followingCount: user._count.following,
        publishedArticleCount: publishedCounts.get(user.id) ?? 0,
        isFollowing: followingSet.has(user.id),
      }

      const reason = reasons?.get(user.id)
      if (reason) {
        result.reason = reason
      }

      return result
    })
  }

  async searchPeople(
    viewerId: string,
    q: string,
    limitInput?: number,
  ): Promise<PeopleSearchResponse> {
    const term = q.trim()
    if (term.length < MIN_PEOPLE_SEARCH_QUERY_LENGTH) {
      return { people: [] }
    }

    const limit = this.clampLimit(
      limitInput,
      DEFAULT_PEOPLE_SEARCH_LIMIT,
      MAX_PEOPLE_SEARCH_LIMIT,
    )

    const users = await prisma.user.findMany({
      where: {
        id: { not: viewerId },
        username: { not: null },
        OR: [
          { username: { contains: term, mode: 'insensitive' } },
          { name: { contains: term, mode: 'insensitive' } },
          { bio: { contains: term, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        username: true,
        name: true,
        bio: true,
        avatarUrl: true,
        _count: {
          select: {
            followers: true,
            following: true,
          },
        },
      },
      take: Math.max(limit * 4, 40),
    })

    const ranked = [...users].sort((a, b) => {
      const scoreDiff = this.scoreSearchMatch(b, term) - this.scoreSearchMatch(a, term)
      if (scoreDiff !== 0) return scoreDiff
      return (a.username ?? '').localeCompare(b.username ?? '')
    })

    const people = await this.mapPeopleResults(viewerId, ranked.slice(0, limit))
    return { people }
  }

  async suggestWriters(
    viewerId: string,
    limitInput?: number,
  ): Promise<SuggestedWritersResponse> {
    const limit = this.clampLimit(
      limitInput,
      DEFAULT_SUGGESTED_WRITERS_LIMIT,
      MAX_SUGGESTED_WRITERS_LIMIT,
    )

    const [preferences, followingRows] = await Promise.all([
      prisma.userPreference.findUnique({
        where: { userId: viewerId },
        select: { interestedCategories: true },
      }),
      prisma.userFollow.findMany({
        where: { followerId: viewerId },
        select: { followingId: true },
      }),
    ])

    const excludedIds = new Set<string>([
      viewerId,
      ...followingRows.map((row) => row.followingId),
    ])
    const followingIds = followingRows.map((row) => row.followingId)
    const interests = preferences?.interestedCategories ?? []

    const scores = new Map<string, number>()
    const reasons = new Map<string, PeopleSuggestionReason>()

    const bump = (
      userId: string,
      amount: number,
      reason: PeopleSuggestionReason,
      reasonPriority: number,
    ) => {
      if (excludedIds.has(userId)) return
      scores.set(userId, (scores.get(userId) ?? 0) + amount)

      const current = reasons.get(userId)
      const currentPriority =
        current === 'shared_interests'
          ? 3
          : current === 'followed_by_following'
            ? 2
            : current === 'active_writer'
              ? 1
              : 0

      if (reasonPriority >= currentPriority) {
        reasons.set(userId, reason)
      }
    }

    if (followingIds.length > 0) {
      const secondHop = await prisma.userFollow.findMany({
        where: {
          followerId: { in: followingIds },
          followingId: { notIn: [...excludedIds] },
          following: { username: { not: null } },
        },
        select: { followingId: true },
        take: 150,
      })

      for (const row of secondHop) {
        bump(row.followingId, 2, 'followed_by_following', 2)
      }
    }

    if (interests.length > 0) {
      const [interestArticles, preferenceMatches] = await Promise.all([
        prisma.article.findMany({
          where: {
            publishedAt: { not: null },
            tags: { has: MY_SPACE_TAG },
            category: { in: interests },
            source: {
              type: SourceType.MANUAL,
              name: MY_SPACE_SOURCE_NAME,
              userId: { notIn: [...excludedIds] },
            },
          },
          select: {
            source: { select: { userId: true } },
          },
          take: 200,
        }),
        prisma.userPreference.findMany({
          where: {
            userId: { notIn: [...excludedIds] },
            interestedCategories: { hasSome: interests },
            user: { username: { not: null } },
          },
          select: { userId: true },
          take: 100,
        }),
      ])

      for (const article of interestArticles) {
        bump(article.source.userId, 3, 'shared_interests', 3)
      }
      for (const pref of preferenceMatches) {
        bump(pref.userId, 3, 'shared_interests', 3)
      }
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const recentArticles = await prisma.article.findMany({
      where: {
        publishedAt: { not: null, gte: thirtyDaysAgo },
        tags: { has: MY_SPACE_TAG },
        source: {
          type: SourceType.MANUAL,
          name: MY_SPACE_SOURCE_NAME,
          userId: { notIn: [...excludedIds] },
        },
      },
      orderBy: { publishedAt: 'desc' },
      select: {
        source: { select: { userId: true } },
      },
      take: 120,
    })

    for (const article of recentArticles) {
      bump(article.source.userId, 1, 'active_writer', 1)
    }

    // Cold start: if nothing scored, fall back to any active My Space writers.
    if (scores.size === 0) {
      const fallback = await prisma.article.findMany({
        where: {
          publishedAt: { not: null },
          tags: { has: MY_SPACE_TAG },
          source: {
            type: SourceType.MANUAL,
            name: MY_SPACE_SOURCE_NAME,
            userId: { notIn: [...excludedIds] },
          },
        },
        orderBy: { publishedAt: 'desc' },
        select: {
          source: { select: { userId: true } },
        },
        take: 80,
      })

      for (const article of fallback) {
        bump(article.source.userId, 1, 'active_writer', 1)
      }
    }

    const topIds = [...scores.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, limit)
      .map(([userId]) => userId)

    if (topIds.length === 0) {
      return { people: [] }
    }

    const users = await prisma.user.findMany({
      where: {
        id: { in: topIds },
        username: { not: null },
      },
      select: {
        id: true,
        username: true,
        name: true,
        bio: true,
        avatarUrl: true,
        _count: {
          select: {
            followers: true,
            following: true,
          },
        },
      },
    })

    const byId = new Map(users.map((user) => [user.id, user]))
    const ordered = topIds
      .map((id) => byId.get(id))
      .filter((user): user is UserRow => Boolean(user))

    const people = await this.mapPeopleResults(viewerId, ordered, reasons)
    return { people }
  }
}

export const peopleService = new PeopleService()
