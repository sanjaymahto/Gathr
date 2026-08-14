import { prisma } from '../plugins/prisma'
import { AppError } from '../utils/errors'

export const READ_COMPLETE_THRESHOLD = 90

export const normalizeReadProgress = (progress: number) =>
  Math.min(100, Math.max(0, Math.round(progress)))

export class ReadProgressService {
  async updateProgress(userId: string, articleId: string, progress: number) {
    const article = await prisma.article.findUnique({ where: { id: articleId } })

    if (!article) {
      throw new AppError('NOT_FOUND', 'Article not found', 404)
    }

    const readProgress = normalizeReadProgress(progress)
    const isRead = readProgress >= READ_COMPLETE_THRESHOLD
    const now = new Date()

    const existing = await prisma.userArticleRead.findUnique({
      where: { userId_articleId: { userId, articleId } },
      select: { openedAt: true },
    })

    await prisma.userArticleRead.upsert({
      where: {
        userId_articleId: { userId, articleId },
      },
      create: { userId, articleId, readProgress, openedAt: now },
      update: {
        readProgress,
        ...(existing?.openedAt ? {} : { openedAt: now }),
      },
    })

    if (isRead) {
      await prisma.savedArticle.updateMany({
        where: { userId, articleId, readAt: null },
        data: { readAt: new Date() },
      })
    }

    return { articleId, readProgress, isRead }
  }

  async markOpened(userId: string, articleId: string) {
    const article = await prisma.article.findUnique({ where: { id: articleId } })

    if (!article) {
      throw new AppError('NOT_FOUND', 'Article not found', 404)
    }

    const existing = await prisma.userArticleRead.findUnique({
      where: { userId_articleId: { userId, articleId } },
      select: { openedAt: true },
    })

    if (existing?.openedAt) {
      return { articleId, isOpened: true }
    }

    const now = new Date()

    await prisma.userArticleRead.upsert({
      where: {
        userId_articleId: { userId, articleId },
      },
      create: { userId, articleId, readProgress: 0, openedAt: now },
      update: { openedAt: now },
    })

    return { articleId, isOpened: true }
  }

  async setReadState(userId: string, articleId: string, read: boolean) {
    const readProgress = read ? 100 : 0
    const now = new Date()

    const existing = await prisma.userArticleRead.findUnique({
      where: { userId_articleId: { userId, articleId } },
      select: { openedAt: true },
    })

    await prisma.userArticleRead.upsert({
      where: {
        userId_articleId: { userId, articleId },
      },
      create: {
        userId,
        articleId,
        readProgress,
        openedAt: read ? now : null,
      },
      update: {
        readProgress,
        ...(read && !existing?.openedAt ? { openedAt: now } : {}),
      },
    })

    return readProgress
  }
}

export const readProgressService = new ReadProgressService()
