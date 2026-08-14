import { randomUUID } from 'node:crypto'
import { SourceStatus, SourceType } from '@prisma/client'
import {
  KnownCategorySlug,
  MY_SPACE_SOURCE_NAME,
  MY_SPACE_SOURCE_URL,
  MY_SPACE_TAG,
  type ArticleCategory,
  type CreateMySpaceArticleRequest,
  type MySpaceArticleDetail,
  type MySpaceArticleListItem,
  type MySpaceArticleStatus,
  type UpdateMySpaceArticleRequest,
} from '@gathr/shared'
import { prisma } from '../plugins/prisma'
import { AppError } from '../utils/errors'
import { categoryService } from './CategoryService'
import { notificationService } from './NotificationService'

const MAX_TITLE_LENGTH = 200
const EXCERPT_LENGTH = 220
const MAX_COVER_IMAGE_LENGTH = 3_500_000

const buildExcerpt = (content: string) => {
  const plain = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*]\([^)]*\)/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>#-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!plain) return null
  if (plain.length <= EXCERPT_LENGTH) return plain
  return `${plain.slice(0, EXCERPT_LENGTH).trimEnd()}…`
}

const extractCoverImageFromContent = (content: string | null | undefined) => {
  if (!content) return null

  const markdownMatch = content.match(/!\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/)
  if (markdownMatch?.[1]) return markdownMatch[1]

  const htmlMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i)
  return htmlMatch?.[1] ?? null
}

const normalizeCoverImage = (value: string | null | undefined) => {
  if (value === undefined) return undefined
  if (value === null) return null

  const trimmed = value.trim()
  if (!trimmed) return null

  if (trimmed.length > MAX_COVER_IMAGE_LENGTH) {
    throw new AppError('VALIDATION_ERROR', 'Cover image is too large', 400)
  }

  const isDataUrl = trimmed.startsWith('data:image/')
  const isHttpUrl = /^https?:\/\//i.test(trimmed)

  if (!isDataUrl && !isHttpUrl) {
    throw new AppError('VALIDATION_ERROR', 'Cover image must be a URL or uploaded image', 400)
  }

  return trimmed
}

const toStatus = (publishedAt: Date | null): MySpaceArticleStatus =>
  publishedAt ? 'published' : 'draft'

export class MySpaceService {
  async getOrCreateMySpaceSource(userId: string) {
    const existing = await prisma.source.findFirst({
      where: { userId, type: SourceType.MANUAL, name: MY_SPACE_SOURCE_NAME },
    })

    if (existing) return existing

    return prisma.source.create({
      data: {
        userId,
        name: MY_SPACE_SOURCE_NAME,
        type: SourceType.MANUAL,
        url: MY_SPACE_SOURCE_URL,
        category: KnownCategorySlug.GENERAL,
        fetchFrequency: 0,
        status: SourceStatus.PAUSED,
      },
    })
  }

  private mapListItem(article: {
    id: string
    title: string
    excerpt: string | null
    content?: string | null
    coverImage?: string | null
    category: string
    updatedAt: Date
    publishedAt: Date | null
  }): MySpaceArticleListItem {
    return {
      id: article.id,
      title: article.title,
      excerpt: article.excerpt,
      coverImage: article.coverImage ?? extractCoverImageFromContent(article.content),
      category: article.category as ArticleCategory,
      status: toStatus(article.publishedAt),
      updatedAt: article.updatedAt.toISOString(),
      publishedAt: article.publishedAt?.toISOString() ?? null,
    }
  }

  private async assertOwnedSpaceArticle(userId: string, articleId: string) {
    const article = await prisma.article.findFirst({
      where: {
        id: articleId,
        source: { userId, type: SourceType.MANUAL, name: MY_SPACE_SOURCE_NAME },
        tags: { has: MY_SPACE_TAG },
      },
    })

    if (!article) {
      throw new AppError('NOT_FOUND', 'My Space article not found', 404)
    }

    return article
  }

  async listArticles(userId: string): Promise<MySpaceArticleListItem[]> {
    const source = await this.getOrCreateMySpaceSource(userId)

    const articles = await prisma.article.findMany({
      where: {
        sourceId: source.id,
        tags: { has: MY_SPACE_TAG },
      },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        excerpt: true,
        content: true,
        coverImage: true,
        category: true,
        updatedAt: true,
        publishedAt: true,
      },
    })

    return articles.map((article) => this.mapListItem(article))
  }

  async getArticle(userId: string, articleId: string): Promise<MySpaceArticleDetail> {
    const article = await this.assertOwnedSpaceArticle(userId, articleId)

    return {
      ...this.mapListItem(article),
      content: article.content ?? '',
    }
  }

  async createArticle(
    userId: string,
    input: CreateMySpaceArticleRequest,
  ): Promise<MySpaceArticleDetail> {
    const title = input.title.trim()
    const content = input.content.trim()
    const category = input.category ?? KnownCategorySlug.GENERAL
    const coverImage = normalizeCoverImage(input.coverImage)

    if (!title) {
      throw new AppError('VALIDATION_ERROR', 'Title is required', 400)
    }

    if (title.length > MAX_TITLE_LENGTH) {
      throw new AppError('VALIDATION_ERROR', `Title must be ${MAX_TITLE_LENGTH} characters or fewer`, 400)
    }

    if (!content) {
      throw new AppError('VALIDATION_ERROR', 'Content is required', 400)
    }

    await categoryService.assertCategorySlug(userId, category)

    const source = await this.getOrCreateMySpaceSource(userId)
    const slug = randomUUID()
    const url = `${MY_SPACE_SOURCE_URL}/${slug}`

    const article = await prisma.article.create({
      data: {
        sourceId: source.id,
        title,
        url,
        canonicalUrl: url,
        content,
        excerpt: buildExcerpt(content),
        coverImage: coverImage ?? null,
        publishedAt: null,
        author: null,
        category,
        tags: [MY_SPACE_TAG],
        importanceScore: 0,
      },
    })

    await prisma.article.update({
      where: { id: article.id },
      data: { storyGroupId: article.id },
    })

    return {
      ...this.mapListItem(article),
      content: article.content ?? '',
    }
  }

  async updateArticle(
    userId: string,
    articleId: string,
    input: UpdateMySpaceArticleRequest,
  ): Promise<MySpaceArticleDetail> {
    await this.assertOwnedSpaceArticle(userId, articleId)

    const data: {
      title?: string
      content?: string
      excerpt?: string | null
      category?: string
      coverImage?: string | null
    } = {}

    if (input.title !== undefined) {
      const title = input.title.trim()
      if (!title) {
        throw new AppError('VALIDATION_ERROR', 'Title is required', 400)
      }
      if (title.length > MAX_TITLE_LENGTH) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Title must be ${MAX_TITLE_LENGTH} characters or fewer`,
          400,
        )
      }
      data.title = title
    }

    if (input.content !== undefined) {
      const content = input.content.trim()
      if (!content) {
        throw new AppError('VALIDATION_ERROR', 'Content is required', 400)
      }
      data.content = content
      data.excerpt = buildExcerpt(content)
    }

    if (input.category !== undefined) {
      await categoryService.assertCategorySlug(userId, input.category)
      data.category = input.category
    }

    if (input.coverImage !== undefined) {
      data.coverImage = normalizeCoverImage(input.coverImage) ?? null
    }

    if (Object.keys(data).length === 0) {
      return this.getArticle(userId, articleId)
    }

    const article = await prisma.article.update({
      where: { id: articleId },
      data,
    })

    return {
      ...this.mapListItem(article),
      content: article.content ?? '',
    }
  }

  async publishArticle(userId: string, articleId: string): Promise<MySpaceArticleDetail> {
    await this.assertOwnedSpaceArticle(userId, articleId)

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { username: true, name: true },
    })

    if (!user) {
      throw new AppError('NOT_FOUND', 'User not found', 404)
    }

    if (!user.username) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Claim a username on your profile before publishing',
        400,
      )
    }

    const article = await prisma.article.update({
      where: { id: articleId },
      data: {
        publishedAt: new Date(),
        author: user.name?.trim() || user.username,
      },
    })

    try {
      const publisherName = user.name?.trim() || user.username
      await notificationService.notifyFollowersOfPublish({
        publisherId: userId,
        articleId: article.id,
        articleTitle: article.title,
        publisherName,
      })
    } catch (error) {
      console.error('[notifications] failed to notify followers of publish', error)
    }

    return {
      ...this.mapListItem(article),
      content: article.content ?? '',
    }
  }

  async unpublishArticle(userId: string, articleId: string): Promise<MySpaceArticleDetail> {
    await this.assertOwnedSpaceArticle(userId, articleId)

    const article = await prisma.article.update({
      where: { id: articleId },
      data: {
        publishedAt: null,
      },
    })

    return {
      ...this.mapListItem(article),
      content: article.content ?? '',
    }
  }

  async deleteArticle(userId: string, articleId: string) {
    await this.assertOwnedSpaceArticle(userId, articleId)

    await prisma.article.delete({
      where: { id: articleId },
    })

    return { deleted: true, articleId }
  }
}

export const mySpaceService = new MySpaceService()
