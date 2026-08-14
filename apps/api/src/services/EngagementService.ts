import { SourceType } from '@prisma/client'
import {
  MAX_CLAPS_PER_USER,
  MAX_COMMENT_LENGTH,
  MIN_COMMENT_LENGTH,
  MY_SPACE_SOURCE_NAME,
  MY_SPACE_TAG,
  NotificationType,
  type ArticleClapState,
  type ArticleCommentItem,
  type ArticleCommentLikeState,
  type CreateArticleCommentRequest,
  type UpdateArticleCommentRequest,
} from '@gathr/shared'
import { prisma } from '../plugins/prisma'
import { AppError } from '../utils/errors'
import { notificationService } from './NotificationService'

type CommentUser = {
  id: string
  username: string | null
  name: string | null
  avatarUrl: string | null
}

type CommentRecord = {
  id: string
  body: string
  parentId: string | null
  createdAt: Date
  updatedAt: Date
  userId: string
  user: CommentUser
  _count?: { likes: number }
  likes?: Array<{ id: string }>
}

export class EngagementService {
  private async assertPublishedMySpaceArticle(articleId: string) {
    const article = await prisma.article.findFirst({
      where: {
        id: articleId,
        publishedAt: { not: null },
        tags: { has: MY_SPACE_TAG },
        source: {
          type: SourceType.MANUAL,
          name: MY_SPACE_SOURCE_NAME,
        },
      },
      select: {
        id: true,
        title: true,
        source: { select: { userId: true } },
      },
    })

    if (!article) {
      throw new AppError('NOT_FOUND', 'Published article not found', 404)
    }

    return article
  }

  private async notifySafely(fn: () => Promise<void>) {
    try {
      await fn()
    } catch (error) {
      console.error('[notifications] failed to create notification', error)
    }
  }

  private async sumClaps(articleId: string) {
    const result = await prisma.articleClap.aggregate({
      where: { articleId },
      _sum: { count: true },
    })
    return result._sum.count ?? 0
  }

  async getClapState(userId: string, articleId: string): Promise<ArticleClapState> {
    await this.assertPublishedMySpaceArticle(articleId)

    const [clapCount, viewerClap] = await Promise.all([
      this.sumClaps(articleId),
      prisma.articleClap.findUnique({
        where: { userId_articleId: { userId, articleId } },
        select: { count: true },
      }),
    ])

    return {
      clapCount,
      viewerClapCount: viewerClap?.count ?? 0,
      maxClapsPerUser: MAX_CLAPS_PER_USER,
    }
  }

  async clapArticle(
    userId: string,
    articleId: string,
    requestedCount?: number,
  ): Promise<ArticleClapState> {
    const article = await this.assertPublishedMySpaceArticle(articleId)

    const existing = await prisma.articleClap.findUnique({
      where: { userId_articleId: { userId, articleId } },
    })

    let nextCount: number
    if (requestedCount !== undefined) {
      nextCount = Math.min(MAX_CLAPS_PER_USER, Math.max(1, Math.floor(requestedCount)))
    } else {
      nextCount = Math.min(MAX_CLAPS_PER_USER, (existing?.count ?? 0) + 1)
    }

    let isFirstClap = false

    if (existing) {
      if (existing.count >= MAX_CLAPS_PER_USER) {
        return this.getClapState(userId, articleId)
      }

      await prisma.articleClap.update({
        where: { userId_articleId: { userId, articleId } },
        data: { count: nextCount },
      })
    } else {
      await prisma.articleClap.create({
        data: { userId, articleId, count: nextCount },
      })
      isFirstClap = true
    }

    if (isFirstClap) {
      await this.notifySafely(async () => {
        const actorLabel = await notificationService.resolveActorLabel(userId)
        await notificationService.create({
          recipientId: article.source.userId,
          actorId: userId,
          type: NotificationType.ARTICLE_CLAP,
          message: `${actorLabel} clapped for "${article.title}"`,
          articleId,
        })
      })
    }

    return this.getClapState(userId, articleId)
  }

  async unclapArticle(userId: string, articleId: string): Promise<ArticleClapState> {
    await this.assertPublishedMySpaceArticle(articleId)

    await prisma.articleClap.deleteMany({
      where: { userId, articleId },
    })

    return this.getClapState(userId, articleId)
  }

  private commentInclude(viewerUserId: string) {
    return {
      user: { select: { id: true, username: true, name: true, avatarUrl: true } },
      _count: { select: { likes: true } },
      likes: {
        where: { userId: viewerUserId },
        select: { id: true },
        take: 1,
      },
    } as const
  }

  private mapCommentNode(
    comment: CommentRecord,
    viewerUserId: string,
    articleOwnerId: string,
    replies: ArticleCommentItem[] = [],
  ): ArticleCommentItem {
    const canDelete = comment.userId === viewerUserId || articleOwnerId === viewerUserId

    return {
      id: comment.id,
      body: comment.body,
      parentId: comment.parentId,
      createdAt: comment.createdAt.toISOString(),
      updatedAt: comment.updatedAt.toISOString(),
      author: {
        id: comment.user.id,
        username: comment.user.username,
        name: comment.user.name,
        avatarUrl: comment.user.avatarUrl,
      },
      isAuthor: comment.userId === articleOwnerId,
      likeCount: comment._count?.likes ?? 0,
      viewerHasLiked: (comment.likes?.length ?? 0) > 0,
      canDelete,
      replies,
    }
  }

  private buildCommentTree(
    comments: CommentRecord[],
    viewerUserId: string,
    articleOwnerId: string,
  ): ArticleCommentItem[] {
    const nodes = new Map<string, ArticleCommentItem>()

    for (const comment of comments) {
      nodes.set(comment.id, this.mapCommentNode(comment, viewerUserId, articleOwnerId, []))
    }

    const roots: ArticleCommentItem[] = []

    for (const comment of comments) {
      const node = nodes.get(comment.id)
      if (!node) continue

      if (comment.parentId && nodes.has(comment.parentId)) {
        nodes.get(comment.parentId)!.replies.push(node)
      } else {
        roots.push(node)
      }
    }

    return roots
  }

  private async getCommentLikeState(
    userId: string,
    commentId: string,
  ): Promise<ArticleCommentLikeState> {
    const [likeCount, viewerLike] = await Promise.all([
      prisma.articleCommentLike.count({ where: { commentId } }),
      prisma.articleCommentLike.findUnique({
        where: { userId_commentId: { userId, commentId } },
        select: { id: true },
      }),
    ])

    return {
      commentId,
      likeCount,
      viewerHasLiked: Boolean(viewerLike),
    }
  }

  async listComments(userId: string, articleId: string): Promise<ArticleCommentItem[]> {
    const article = await this.assertPublishedMySpaceArticle(articleId)

    const comments = await prisma.articleComment.findMany({
      where: { articleId },
      orderBy: { createdAt: 'asc' },
      include: this.commentInclude(userId),
    })

    return this.buildCommentTree(comments, userId, article.source.userId)
  }

  async createComment(
    userId: string,
    articleId: string,
    input: CreateArticleCommentRequest,
  ): Promise<ArticleCommentItem> {
    const article = await this.assertPublishedMySpaceArticle(articleId)
    const body = input.body.trim()

    if (body.length < MIN_COMMENT_LENGTH) {
      throw new AppError('VALIDATION_ERROR', 'Comment cannot be empty', 400)
    }

    if (body.length > MAX_COMMENT_LENGTH) {
      throw new AppError(
        'VALIDATION_ERROR',
        `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer`,
        400,
      )
    }

    if (input.parentId) {
      const parent = await prisma.articleComment.findFirst({
        where: { id: input.parentId, articleId },
        select: { id: true, userId: true },
      })

      if (!parent) {
        throw new AppError('NOT_FOUND', 'Parent comment not found', 404)
      }
    }

    const parentId = input.parentId ?? null

    const comment = await prisma.articleComment.create({
      data: {
        userId,
        articleId,
        body,
        parentId,
      },
      include: this.commentInclude(userId),
    })

    await this.notifySafely(async () => {
      const actorLabel = await notificationService.resolveActorLabel(userId)
      const articleOwnerId = article.source.userId

      if (parentId) {
        const parent = await prisma.articleComment.findUnique({
          where: { id: parentId },
          select: { userId: true },
        })

        if (parent && parent.userId !== userId) {
          await notificationService.create({
            recipientId: parent.userId,
            actorId: userId,
            type: NotificationType.COMMENT_REPLY,
            message: `${actorLabel} replied to your comment on "${article.title}"`,
            articleId,
            commentId: comment.id,
          })
        }

        if (articleOwnerId !== userId && articleOwnerId !== parent?.userId) {
          await notificationService.create({
            recipientId: articleOwnerId,
            actorId: userId,
            type: NotificationType.ARTICLE_COMMENT,
            message: `${actorLabel} commented on "${article.title}"`,
            articleId,
            commentId: comment.id,
          })
        }
      } else if (articleOwnerId !== userId) {
        await notificationService.create({
          recipientId: articleOwnerId,
          actorId: userId,
          type: NotificationType.ARTICLE_COMMENT,
          message: `${actorLabel} commented on "${article.title}"`,
          articleId,
          commentId: comment.id,
        })
      }
    })

    return this.mapCommentNode(comment, userId, article.source.userId)
  }

  async updateComment(
    userId: string,
    articleId: string,
    commentId: string,
    input: UpdateArticleCommentRequest,
  ): Promise<ArticleCommentItem> {
    const article = await this.assertPublishedMySpaceArticle(articleId)
    const body = input.body.trim()

    if (body.length < MIN_COMMENT_LENGTH) {
      throw new AppError('VALIDATION_ERROR', 'Comment cannot be empty', 400)
    }

    if (body.length > MAX_COMMENT_LENGTH) {
      throw new AppError(
        'VALIDATION_ERROR',
        `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer`,
        400,
      )
    }

    const existing = await prisma.articleComment.findFirst({
      where: { id: commentId, articleId },
      select: { id: true, userId: true },
    })

    if (!existing) {
      throw new AppError('NOT_FOUND', 'Comment not found', 404)
    }

    if (existing.userId !== userId) {
      throw new AppError('FORBIDDEN', 'You can only edit your own comments', 403)
    }

    const comment = await prisma.articleComment.update({
      where: { id: commentId },
      data: { body },
      include: this.commentInclude(userId),
    })

    return this.mapCommentNode(comment, userId, article.source.userId)
  }

  async deleteComment(userId: string, articleId: string, commentId: string) {
    const article = await this.assertPublishedMySpaceArticle(articleId)

    const existing = await prisma.articleComment.findFirst({
      where: { id: commentId, articleId },
      select: { id: true, userId: true },
    })

    if (!existing) {
      throw new AppError('NOT_FOUND', 'Comment not found', 404)
    }

    const isOwner = existing.userId === userId
    const isArticleAuthor = article.source.userId === userId

    if (!isOwner && !isArticleAuthor) {
      throw new AppError('FORBIDDEN', 'You cannot delete this comment', 403)
    }

    await prisma.articleComment.delete({ where: { id: commentId } })

    return { deleted: true, commentId }
  }

  async likeComment(
    userId: string,
    articleId: string,
    commentId: string,
  ): Promise<ArticleCommentLikeState> {
    await this.assertPublishedMySpaceArticle(articleId)

    const comment = await prisma.articleComment.findFirst({
      where: { id: commentId, articleId },
      select: { id: true },
    })

    if (!comment) {
      throw new AppError('NOT_FOUND', 'Comment not found', 404)
    }

    await prisma.articleCommentLike.upsert({
      where: { userId_commentId: { userId, commentId } },
      create: { userId, commentId },
      update: {},
    })

    return this.getCommentLikeState(userId, commentId)
  }

  async unlikeComment(
    userId: string,
    articleId: string,
    commentId: string,
  ): Promise<ArticleCommentLikeState> {
    await this.assertPublishedMySpaceArticle(articleId)

    const comment = await prisma.articleComment.findFirst({
      where: { id: commentId, articleId },
      select: { id: true },
    })

    if (!comment) {
      throw new AppError('NOT_FOUND', 'Comment not found', 404)
    }

    await prisma.articleCommentLike.deleteMany({
      where: { userId, commentId },
    })

    return this.getCommentLikeState(userId, commentId)
  }
}

export const engagementService = new EngagementService()
