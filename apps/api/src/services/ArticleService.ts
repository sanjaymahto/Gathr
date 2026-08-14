import { Prisma, SourceType } from '@prisma/client'
import {
  ArticleSort,
  FeedMode,
  INTEREST_FEED_OVERLAP_THRESHOLD,
  MIN_INTERESTS,
  MY_SPACE_SOURCE_NAME,
  MY_SPACE_TAG,
  resolveFeedCategoriesFromInterests,
  type ArticleDetail,
  type ArticleWithRelations,
  type GetArticlesQuery,
  type RelatedStoryArticle,
} from '@gathr/shared'
import { prisma } from '../plugins/prisma'
import { AppError } from '../utils/errors'
import { READ_COMPLETE_THRESHOLD } from './ReadProgressService'

const articleInclude = {
  source: {
    include: {
      user: { select: { username: true, avatarUrl: true } },
    },
  },
  summary: true,
  savedBy: { select: { userId: true, createdAt: true, readAt: true, note: true } },
  favoritedBy: { select: { userId: true, createdAt: true } },
  readBy: { select: { userId: true, readProgress: true, openedAt: true } },
  _count: { select: { comments: true } },
} satisfies Prisma.ArticleInclude

type ArticleRecord = Prisma.ArticleGetPayload<{ include: typeof articleInclude }>

const publishedMySpaceFilter: Prisma.ArticleWhereInput = {
  publishedAt: { not: null },
  tags: { has: MY_SPACE_TAG },
  source: { type: SourceType.MANUAL, name: MY_SPACE_SOURCE_NAME },
}

export class ArticleService {
  private buildSearchFilter(q?: string): Prisma.ArticleWhereInput | undefined {
    const term = q?.trim()
    if (!term) return undefined

    return {
      OR: [
        { title: { contains: term, mode: 'insensitive' } },
        { excerpt: { contains: term, mode: 'insensitive' } },
        { author: { contains: term, mode: 'insensitive' } },
        { source: { name: { contains: term, mode: 'insensitive' } } },
        { summary: { summary: { contains: term, mode: 'insensitive' } } },
        { summary: { whyItMatters: { contains: term, mode: 'insensitive' } } },
      ],
    }
  }

  /**
   * Writers the viewer does not follow whose declared interests cover at least
   * INTEREST_FEED_OVERLAP_THRESHOLD of the viewer's interests.
   */
  private async getInterestMatchedWriterIds(viewerId: string): Promise<string[]> {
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

    const viewerInterests = preferences?.interestedCategories ?? []
    if (viewerInterests.length < MIN_INTERESTS) return []

    const excludedIds = [viewerId, ...followingRows.map((row) => row.followingId)]
    const candidates = await prisma.userPreference.findMany({
      where: {
        userId: { notIn: excludedIds },
        interestedCategories: { hasSome: viewerInterests },
        user: { username: { not: null } },
      },
      select: { userId: true, interestedCategories: true },
      take: 200,
    })

    const viewerSet = new Set(viewerInterests)
    return candidates
      .filter((candidate) => {
        if (candidate.interestedCategories.length === 0) return false
        const sharedCount = candidate.interestedCategories.filter((interest) =>
          viewerSet.has(interest),
        ).length
        return sharedCount / viewerInterests.length >= INTEREST_FEED_OVERLAP_THRESHOLD
      })
      .map((candidate) => candidate.userId)
  }

  private async buildArticleWhere(
    userId: string,
    query: GetArticlesQuery,
  ): Promise<Prisma.ArticleWhereInput> {
    const isLibraryView = Boolean(query.saved || query.favorite)
    const filters: Prisma.ArticleWhereInput[] = []

    if (isLibraryView) {
      // Own feed articles, plus any published My Space pieces the user bookmarked/favorited
      filters.push({
        OR: [{ source: { userId } }, publishedMySpaceFilter],
      })
    } else {
      const interestMatchedWriterIds = await this.getInterestMatchedWriterIds(userId)
      const feedSources: Prisma.ArticleWhereInput[] = [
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
        {
          ...publishedMySpaceFilter,
          source: {
            type: SourceType.MANUAL,
            name: MY_SPACE_SOURCE_NAME,
            user: {
              followers: { some: { followerId: userId } },
            },
          },
        },
      ]

      if (interestMatchedWriterIds.length > 0) {
        feedSources.push({
          ...publishedMySpaceFilter,
          source: {
            type: SourceType.MANUAL,
            name: MY_SPACE_SOURCE_NAME,
            userId: { in: interestMatchedWriterIds },
          },
        })
      }

      // Own sources, followed writers, and high interest-overlap writers
      filters.push({ OR: feedSources })
    }

    if (query.category) {
      filters.push({ category: query.category })
    }

    if (query.sourceId) {
      filters.push({ sourceId: query.sourceId })
    }

    const preferences = await prisma.userPreference.findUnique({
      where: { userId },
      select: {
        interestedCategories: true,
        mutedKeywords: true,
        mutedSourceIds: true,
      },
    })

    // Mute sources (own feed articles from muted sources)
    const mutedSourceIds = preferences?.mutedSourceIds ?? []
    if (mutedSourceIds.length > 0) {
      filters.push({ sourceId: { notIn: mutedSourceIds } })
    }

    // Mute keywords in title / excerpt
    const mutedKeywords = preferences?.mutedKeywords ?? []
    for (const keyword of mutedKeywords) {
      filters.push({
        AND: [
          { NOT: { title: { contains: keyword, mode: 'insensitive' } } },
          {
            OR: [
              { excerpt: null },
              { NOT: { excerpt: { contains: keyword, mode: 'insensitive' } } },
            ],
          },
        ],
      })
    }

    // For You: prefer articles whose category matches mapped interests (when set)
    if (!isLibraryView && query.feed === FeedMode.FOR_YOU && !query.category) {
      const feedCategories = resolveFeedCategoriesFromInterests(
        preferences?.interestedCategories ?? [],
      )
      if (feedCategories.length > 0) {
        filters.push({
          OR: [
            { category: { in: feedCategories } },
            { tags: { hasSome: preferences?.interestedCategories ?? [] } },
          ],
        })
      }
    }

    // Unread outside bookmarks: not fully read via progress or saved readAt
    if (query.unread && !query.saved) {
      filters.push({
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
      })
    }

    const searchFilter = this.buildSearchFilter(query.q)
    if (searchFilter) {
      filters.push(searchFilter)
    }

    if (filters.length === 1) return filters[0]

    return { AND: filters }
  }

  /** Resolve feed mode into sort + unread flags without overriding explicit query params. */
  private resolveFeedMode(query: GetArticlesQuery): GetArticlesQuery {
    if (!query.feed || query.saved || query.favorite) return query

    if (query.feed === FeedMode.FOLLOWING) {
      return {
        ...query,
        sort: query.sort ?? ArticleSort.DATE,
      }
    }

    if (query.feed === FeedMode.FOR_YOU) {
      return {
        ...query,
        sort: query.sort ?? ArticleSort.IMPORTANCE,
      }
    }

    if (query.feed === FeedMode.UNREAD) {
      return {
        ...query,
        unread: true,
        sort: query.sort ?? ArticleSort.DATE,
      }
    }

    return query
  }

  private mapArticle(article: ArticleRecord, userId: string): ArticleWithRelations {
    const savedEntry = article.savedBy.find((saved) => saved.userId === userId)
    const favoriteEntry = article.favoritedBy.find((entry) => entry.userId === userId)
    const readEntry = article.readBy.find((entry) => entry.userId === userId)
    const readProgress = readEntry?.readProgress ?? 0
    const isPublishedMySpace =
      Boolean(article.publishedAt) && article.tags.includes(MY_SPACE_TAG)
    const isOpened =
      Boolean(readEntry?.openedAt) ||
      readProgress > 0 ||
      Boolean(savedEntry?.readAt)

    return {
      id: article.id,
      title: article.title,
      url: article.url,
      canonicalUrl: article.canonicalUrl,
      storyGroupId: article.storyGroupId,
      excerpt: article.excerpt,
      coverImage: article.coverImage,
      createdAt: article.createdAt.toISOString(),
      publishedAt: article.publishedAt?.toISOString() ?? null,
      updatedAt: article.updatedAt.toISOString(),
      author: article.author,
      profileUsername: isPublishedMySpace ? article.source.user.username : null,
      profileAvatarUrl: isPublishedMySpace ? article.source.user.avatarUrl : null,
      category: article.category,
      tags: article.tags,
      importanceScore: article.importanceScore,
      isSaved: Boolean(savedEntry),
      isFavorite: Boolean(favoriteEntry),
      isRead: Boolean(savedEntry?.readAt) || readProgress >= READ_COMPLETE_THRESHOLD,
      isOpened,
      readProgress,
      savedAt: savedEntry?.createdAt.toISOString() ?? null,
      favoriteAt: favoriteEntry?.createdAt.toISOString() ?? null,
      note: savedEntry?.note ?? null,
      commentCount: article._count.comments,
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
      clusterSize: 1,
      relatedArticles: [],
    }
  }

  private clusterKey(article: {
    id: string
    storyGroupId: string | null
    canonicalUrl: string | null
  }) {
    // Explicit multi-article cluster (storyGroupId differs from self id)
    if (article.storyGroupId && article.storyGroupId !== article.id) {
      return `g:${article.storyGroupId}`
    }
    // Soft-cluster same URL even when rows are still self-grouped
    if (article.canonicalUrl) {
      return `u:${article.canonicalUrl}`
    }
    return `i:${article.storyGroupId ?? article.id}`
  }

  private collapseStoryClusters(
    articles: ArticleRecord[],
    userId: string,
  ): ArticleWithRelations[] {
    const groups = new Map<string, ArticleRecord[]>()
    const order: string[] = []

    for (const article of articles) {
      const key = this.clusterKey(article)
      const existing = groups.get(key)
      if (existing) {
        existing.push(article)
      } else {
        groups.set(key, [article])
        order.push(key)
      }
    }

    return order.map((key) => {
      const members = groups.get(key) ?? []
      const representative = members[0]!
      const mapped = this.mapArticle(representative, userId)
      const relatedArticles: RelatedStoryArticle[] = members.slice(1).map((member) => ({
        id: member.id,
        title: member.title,
        url: member.url,
        importanceScore: member.importanceScore,
        source: {
          id: member.source.id,
          name: member.source.name,
          type: member.source.type,
        },
      }))

      return {
        ...mapped,
        storyGroupId: representative.storyGroupId ?? key,
        clusterSize: members.length,
        relatedArticles,
      }
    })
  }

  private async countStoryClusters(where: Prisma.ArticleWhereInput): Promise<number> {
    const rows = await prisma.article.findMany({
      where,
      select: { id: true, storyGroupId: true, canonicalUrl: true },
    })

    return new Set(rows.map((row) => this.clusterKey(row))).size
  }

  async getArticles(userId: string, query: GetArticlesQuery) {
    const resolved = this.resolveFeedMode(query)
    const page = resolved.page ?? 1
    const limit = Math.min(resolved.limit ?? 20, 50)
    const skip = (page - 1) * limit
    const sort: ArticleSort = resolved.sort ?? ArticleSort.IMPORTANCE
    const articleWhere = await this.buildArticleWhere(userId, resolved)

    if (resolved.saved) {
      const savedWhere: Prisma.SavedArticleWhereInput = {
        userId,
        ...(resolved.unread ? { readAt: null } : {}),
        article: articleWhere,
      }

      const savedOrderBy: Prisma.SavedArticleOrderByWithRelationInput =
        sort === ArticleSort.IMPORTANCE
          ? { article: { importanceScore: 'desc' } }
          : { createdAt: 'desc' }

      const [savedEntries, total] = await Promise.all([
        prisma.savedArticle.findMany({
          where: savedWhere,
          include: {
            article: {
              include: articleInclude,
            },
          },
          orderBy: savedOrderBy,
          skip,
          take: limit,
        }),
        prisma.savedArticle.count({ where: savedWhere }),
      ])

      return {
        data: savedEntries.map((entry) => this.mapArticle(entry.article, userId)),
        meta: { total, page, limit },
      }
    }

    if (resolved.favorite) {
      const favoriteWhere: Prisma.FavoriteArticleWhereInput = {
        userId,
        article: articleWhere,
      }

      const favoriteOrderBy: Prisma.FavoriteArticleOrderByWithRelationInput =
        sort === ArticleSort.IMPORTANCE
          ? { article: { importanceScore: 'desc' } }
          : { createdAt: 'desc' }

      const [favoriteEntries, total] = await Promise.all([
        prisma.favoriteArticle.findMany({
          where: favoriteWhere,
          include: {
            article: {
              include: articleInclude,
            },
          },
          orderBy: favoriteOrderBy,
          skip,
          take: limit,
        }),
        prisma.favoriteArticle.count({ where: favoriteWhere }),
      ])

      return {
        data: favoriteEntries.map((entry) => this.mapArticle(entry.article, userId)),
        meta: { total, page, limit },
      }
    }

    // For You with interest filter may be empty early on — fall back to ranked full feed
    let effectiveWhere = articleWhere
    if (resolved.feed === FeedMode.FOR_YOU && !resolved.category) {
      const matchingCount = await prisma.article.count({ where: articleWhere })
      if (matchingCount === 0) {
        effectiveWhere = await this.buildArticleWhere(userId, {
          ...resolved,
          feed: undefined,
        })
      }
    }

    const orderBy: Prisma.ArticleOrderByWithRelationInput =
      sort === ArticleSort.DATE ? { publishedAt: 'desc' } : { importanceScore: 'desc' }

    const shouldGroup = resolved.grouped !== false && !resolved.sourceId

    if (!shouldGroup) {
      const [articles, total] = await Promise.all([
        prisma.article.findMany({
          where: effectiveWhere,
          include: articleInclude,
          orderBy,
          skip,
          take: limit,
        }),
        prisma.article.count({ where: effectiveWhere }),
      ])

      return {
        data: articles.map((article) => this.mapArticle(article, userId)),
        meta: { total, page, limit },
      }
    }

    const fetchWindow = (skip + limit) * 5
    const [candidates, total] = await Promise.all([
      prisma.article.findMany({
        where: effectiveWhere,
        include: articleInclude,
        orderBy,
        take: fetchWindow,
      }),
      this.countStoryClusters(effectiveWhere),
    ])

    const clustered = this.collapseStoryClusters(candidates, userId)
    const pageItems = clustered.slice(skip, skip + limit)

    return {
      data: pageItems,
      meta: { total, page, limit },
    }
  }

  async getArticleById(userId: string, id: string): Promise<ArticleDetail> {
    const article = await prisma.article.findFirst({
      where: {
        id,
        OR: [{ source: { userId } }, publishedMySpaceFilter],
      },
      include: articleInclude,
    })

    if (!article) {
      throw new AppError('NOT_FOUND', 'Article not found', 404)
    }

    return {
      ...this.mapArticle(article, userId),
      content: article.content,
    }
  }

  private async assertSaveableArticle(userId: string, articleId: string) {
    const article = await prisma.article.findFirst({
      where: {
        id: articleId,
        OR: [{ source: { userId } }, publishedMySpaceFilter],
      },
      select: { id: true },
    })

    if (!article) {
      throw new AppError('NOT_FOUND', 'Article not found', 404)
    }
  }

  async saveArticle(userId: string, articleId: string) {
    await this.assertSaveableArticle(userId, articleId)

    await prisma.savedArticle.upsert({
      where: {
        userId_articleId: { userId, articleId },
      },
      update: {},
      create: { userId, articleId },
    })

    return { saved: true, articleId }
  }

  async unsaveArticle(userId: string, articleId: string) {
    await prisma.savedArticle.deleteMany({
      where: { userId, articleId },
    })

    return { saved: false, articleId }
  }

  async favoriteArticle(userId: string, articleId: string) {
    await this.assertSaveableArticle(userId, articleId)

    await prisma.favoriteArticle.upsert({
      where: {
        userId_articleId: { userId, articleId },
      },
      update: {},
      create: { userId, articleId },
    })

    return { favorite: true, articleId }
  }

  async unfavoriteArticle(userId: string, articleId: string) {
    await prisma.favoriteArticle.deleteMany({
      where: { userId, articleId },
    })

    return { favorite: false, articleId }
  }

  async updateBookmarkNote(userId: string, articleId: string, note: string | null) {
    const savedEntry = await prisma.savedArticle.findUnique({
      where: {
        userId_articleId: { userId, articleId },
      },
    })

    if (!savedEntry) {
      throw new AppError('NOT_FOUND', 'Bookmark not found', 404)
    }

    const normalizedNote = note?.trim() || null

    await prisma.savedArticle.update({
      where: {
        userId_articleId: { userId, articleId },
      },
      data: { note: normalizedNote },
    })

    return { articleId, note: normalizedNote }
  }
}
