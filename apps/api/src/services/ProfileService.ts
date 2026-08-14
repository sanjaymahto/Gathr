import { SourceType } from '@prisma/client'
import {
  MY_SPACE_SOURCE_NAME,
  MY_SPACE_TAG,
  normalizeUsername,
  type ArticleCategory,
  type PublicArticleDetail,
  type PublicArticleListItem,
  type PublicProfile,
  type PublicProfileResponse,
} from '@gathr/shared'
import { prisma } from '../plugins/prisma'
import { AppError } from '../utils/errors'

const extractCoverImageFromContent = (content: string | null | undefined) => {
  if (!content) return null

  const markdownMatch = content.match(/!\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/)
  if (markdownMatch?.[1]) return markdownMatch[1]

  const htmlMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i)
  return htmlMatch?.[1] ?? null
}

export class ProfileService {
  private mapListItem(
    article: {
      id: string
      title: string
      excerpt: string | null
      content?: string | null
      coverImage?: string | null
      category: string
      publishedAt: Date | null
      author: string | null
      savedBy?: { userId: string }[]
      favoritedBy?: { userId: string }[]
      clapCount: number
      commentCount: number
    },
    viewerUserId: string,
  ): PublicArticleListItem {
    if (!article.publishedAt) {
      throw new AppError('NOT_FOUND', 'Article not found', 404)
    }

    return {
      id: article.id,
      title: article.title,
      excerpt: article.excerpt,
      coverImage: article.coverImage ?? extractCoverImageFromContent(article.content),
      category: article.category as ArticleCategory,
      publishedAt: article.publishedAt.toISOString(),
      author: article.author,
      isSaved: Boolean(article.savedBy?.some((entry) => entry.userId === viewerUserId)),
      isFavorite: Boolean(article.favoritedBy?.some((entry) => entry.userId === viewerUserId)),
      clapCount: article.clapCount,
      commentCount: article.commentCount,
    }
  }

  private async buildPublicProfile(
    user: {
      id: string
      username: string
      name: string | null
      bio: string | null
      avatarUrl: string | null
    },
    viewerUserId: string,
    publishedArticleCount?: number,
  ): Promise<PublicProfile> {
    const [followerCount, followingCount, isFollowing, resolvedPublishedCount] =
      await Promise.all([
        prisma.userFollow.count({ where: { followingId: user.id } }),
        prisma.userFollow.count({ where: { followerId: user.id } }),
        viewerUserId === user.id
          ? Promise.resolve(false)
          : prisma.userFollow
              .findUnique({
                where: {
                  followerId_followingId: {
                    followerId: viewerUserId,
                    followingId: user.id,
                  },
                },
                select: { id: true },
              })
              .then((row) => Boolean(row)),
        publishedArticleCount !== undefined
          ? Promise.resolve(publishedArticleCount)
          : prisma.article.count({
              where: {
                publishedAt: { not: null },
                tags: { has: MY_SPACE_TAG },
                source: {
                  userId: user.id,
                  type: SourceType.MANUAL,
                  name: MY_SPACE_SOURCE_NAME,
                },
              },
            }),
      ])

    return {
      username: user.username,
      name: user.name,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
      publishedArticleCount: resolvedPublishedCount,
      followerCount,
      followingCount,
      isFollowing,
    }
  }

  async getPublicProfile(
    usernameInput: string,
    viewerUserId: string,
  ): Promise<PublicProfileResponse> {
    const username = normalizeUsername(usernameInput)

    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        name: true,
        bio: true,
        avatarUrl: true,
      },
    })

    if (!user?.username) {
      throw new AppError('NOT_FOUND', 'Profile not found', 404)
    }

    const articles = await prisma.article.findMany({
      where: {
        publishedAt: { not: null },
        tags: { has: MY_SPACE_TAG },
        source: {
          userId: user.id,
          type: SourceType.MANUAL,
          name: MY_SPACE_SOURCE_NAME,
        },
      },
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true,
        title: true,
        excerpt: true,
        content: true,
        coverImage: true,
        category: true,
        publishedAt: true,
        author: true,
        savedBy: {
          where: { userId: viewerUserId },
          select: { userId: true },
        },
        favoritedBy: {
          where: { userId: viewerUserId },
          select: { userId: true },
        },
        claps: { select: { count: true } },
        _count: { select: { comments: true } },
      },
    })

    const profile = await this.buildPublicProfile(
      {
        id: user.id,
        username: user.username,
        name: user.name,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
      },
      viewerUserId,
      articles.length,
    )

    return {
      profile,
      articles: articles.map((article) =>
        this.mapListItem(
          {
            ...article,
            clapCount: article.claps.reduce((sum, clap) => sum + clap.count, 0),
            commentCount: article._count.comments,
          },
          viewerUserId,
        ),
      ),
    }
  }

  async getPublicArticle(
    usernameInput: string,
    articleId: string,
    viewerUserId: string,
  ): Promise<PublicArticleDetail> {
    const username = normalizeUsername(usernameInput)

    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        name: true,
        bio: true,
        avatarUrl: true,
      },
    })

    if (!user?.username) {
      throw new AppError('NOT_FOUND', 'Profile not found', 404)
    }

    const article = await prisma.article.findFirst({
      where: {
        id: articleId,
        publishedAt: { not: null },
        tags: { has: MY_SPACE_TAG },
        source: {
          userId: user.id,
          type: SourceType.MANUAL,
          name: MY_SPACE_SOURCE_NAME,
        },
      },
      include: {
        savedBy: {
          where: { userId: viewerUserId },
          select: { userId: true },
        },
        favoritedBy: {
          where: { userId: viewerUserId },
          select: { userId: true },
        },
        claps: { select: { userId: true, count: true } },
        _count: { select: { comments: true } },
      },
    })

    if (!article || !article.publishedAt) {
      throw new AppError('NOT_FOUND', 'Article not found', 404)
    }

    const viewerClap = article.claps.find((clap) => clap.userId === viewerUserId)
    const authorProfile = await this.buildPublicProfile(
      {
        id: user.id,
        username: user.username,
        name: user.name,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
      },
      viewerUserId,
    )

    return {
      ...this.mapListItem(
        {
          ...article,
          clapCount: article.claps.reduce((sum, clap) => sum + clap.count, 0),
          commentCount: article._count.comments,
        },
        viewerUserId,
      ),
      content: article.content ?? '',
      updatedAt: article.updatedAt.toISOString(),
      viewerClapCount: viewerClap?.count ?? 0,
      authorProfile,
    }
  }
}

export const profileService = new ProfileService()
