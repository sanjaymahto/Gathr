import {
  NOTIFICATION_LIST_LIMIT,
  NOTIFICATION_LIST_MAX_LIMIT,
  NotificationType,
  type NotificationItem,
  type NotificationListResponse,
  type UnreadCountResponse,
} from '@gathr/shared'
import { NotificationType as PrismaNotificationType } from '@prisma/client'
import { prisma } from '../plugins/prisma'
import { AppError } from '../utils/errors'

type CreateNotificationInput = {
  recipientId: string
  actorId?: string | null
  type: NotificationType
  message: string
  articleId?: string | null
  commentId?: string | null
}

type ActorPreview = {
  id: string
  username: string | null
  name: string | null
  avatarUrl: string | null
}

const actorSelect = {
  id: true,
  username: true,
  name: true,
  avatarUrl: true,
} as const

const displayName = (user: { name: string | null; username: string | null }) =>
  user.name?.trim() || user.username || 'Someone'

export class NotificationService {
  async create(input: CreateNotificationInput): Promise<void> {
    if (input.actorId && input.actorId === input.recipientId) return

    await prisma.notification.create({
      data: {
        recipientId: input.recipientId,
        actorId: input.actorId ?? null,
        type: input.type as PrismaNotificationType,
        message: input.message,
        articleId: input.articleId ?? null,
        commentId: input.commentId ?? null,
      },
    })
  }

  /**
   * One batched notification when a personal source ingest creates new articles.
   */
  async notifyNewFeedArticles(params: {
    recipientId: string
    sourceName: string
    count: number
    firstArticleId: string
  }): Promise<void> {
    if (params.count <= 0) return

    const message =
      params.count === 1
        ? `1 new article from ${params.sourceName}`
        : `${params.count} new articles from ${params.sourceName}`

    await this.create({
      recipientId: params.recipientId,
      type: NotificationType.NEW_FEED_ARTICLES,
      message,
      articleId: params.firstArticleId,
    })
  }

  /**
   * Fan-out a "followed user published" notification to all followers.
   * Failures are swallowed by the caller via try/catch.
   */
  async notifyFollowersOfPublish(params: {
    publisherId: string
    articleId: string
    articleTitle: string
    publisherName: string
  }): Promise<void> {
    const followers = await prisma.userFollow.findMany({
      where: { followingId: params.publisherId },
      select: { followerId: true },
    })

    if (followers.length === 0) return

    const message = `${params.publisherName} published "${params.articleTitle}"`

    await prisma.notification.createMany({
      data: followers.map((follow) => ({
        recipientId: follow.followerId,
        actorId: params.publisherId,
        type: PrismaNotificationType.FOLLOWED_USER_PUBLISHED,
        message,
        articleId: params.articleId,
      })),
    })
  }

  async list(
    recipientId: string,
    options?: { cursor?: string; limit?: number },
  ): Promise<NotificationListResponse> {
    const limit = Math.min(
      Math.max(1, options?.limit ?? NOTIFICATION_LIST_LIMIT),
      NOTIFICATION_LIST_MAX_LIMIT,
    )

    const rows = await prisma.notification.findMany({
      where: { recipientId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(options?.cursor
        ? {
            cursor: { id: options.cursor },
            skip: 1,
          }
        : {}),
      include: {
        actor: { select: actorSelect },
      },
    })

    const hasMore = rows.length > limit
    const page = hasMore ? rows.slice(0, limit) : rows
    const articleIds = [
      ...new Set(page.map((row) => row.articleId).filter((id): id is string => Boolean(id))),
    ]

    const articles =
      articleIds.length > 0
        ? await prisma.article.findMany({
            where: { id: { in: articleIds } },
            select: {
              id: true,
              title: true,
              source: {
                select: {
                  user: { select: { username: true } },
                },
              },
            },
          })
        : []

    const articleById = new Map(
      articles.map((article) => [
        article.id,
        {
          id: article.id,
          title: article.title,
          authorUsername: article.source.user.username,
        },
      ]),
    )

    const items: NotificationItem[] = page.map((row) => ({
      id: row.id,
      type: row.type as NotificationType,
      message: row.message,
      readAt: row.readAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      actor: row.actor
        ? {
            id: row.actor.id,
            username: row.actor.username,
            name: row.actor.name,
            avatarUrl: row.actor.avatarUrl,
          }
        : null,
      article: row.articleId ? (articleById.get(row.articleId) ?? null) : null,
      commentId: row.commentId,
    }))

    return {
      items,
      nextCursor: hasMore ? page[page.length - 1]?.id ?? null : null,
    }
  }

  async unreadCount(recipientId: string): Promise<UnreadCountResponse> {
    const count = await prisma.notification.count({
      where: { recipientId, readAt: null },
    })
    return { count }
  }

  async markRead(recipientId: string, notificationId: string): Promise<NotificationItem> {
    const existing = await prisma.notification.findFirst({
      where: { id: notificationId, recipientId },
      include: { actor: { select: actorSelect } },
    })

    if (!existing) {
      throw new AppError('NOT_FOUND', 'Notification not found', 404)
    }

    const row =
      existing.readAt == null
        ? await prisma.notification.update({
            where: { id: notificationId },
            data: { readAt: new Date() },
            include: { actor: { select: actorSelect } },
          })
        : existing

    let article: NotificationItem['article'] = null
    if (row.articleId) {
      const found = await prisma.article.findUnique({
        where: { id: row.articleId },
        select: {
          id: true,
          title: true,
          source: { select: { user: { select: { username: true } } } },
        },
      })
      if (found) {
        article = {
          id: found.id,
          title: found.title,
          authorUsername: found.source.user.username,
        }
      }
    }

    return {
      id: row.id,
      type: row.type as NotificationType,
      message: row.message,
      readAt: row.readAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      actor: row.actor
        ? {
            id: row.actor.id,
            username: row.actor.username,
            name: row.actor.name,
            avatarUrl: row.actor.avatarUrl,
          }
        : null,
      article,
      commentId: row.commentId,
    }
  }

  async markAllRead(recipientId: string): Promise<{ updated: number }> {
    const result = await prisma.notification.updateMany({
      where: { recipientId, readAt: null },
      data: { readAt: new Date() },
    })
    return { updated: result.count }
  }

  async clearAll(recipientId: string): Promise<{ deleted: number }> {
    const result = await prisma.notification.deleteMany({
      where: { recipientId },
    })
    return { deleted: result.count }
  }

  async resolveActorLabel(actorId: string): Promise<string> {
    const actor = await prisma.user.findUnique({
      where: { id: actorId },
      select: { name: true, username: true },
    })
    if (!actor) return 'Someone'
    return displayName(actor)
  }

  async getActorPreview(actorId: string): Promise<ActorPreview | null> {
    return prisma.user.findUnique({
      where: { id: actorId },
      select: actorSelect,
    })
  }
}

export const notificationService = new NotificationService()
