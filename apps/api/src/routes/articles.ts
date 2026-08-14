import type { FastifyInstance } from 'fastify'
import { ARTICLE_SORT_VALUES, FEED_MODE_VALUES } from '@gathr/shared'
import { z } from 'zod'
import { categoryService } from '../services/CategoryService'
import { ArticleService } from '../services/ArticleService'
import { BookmarkService } from '../services/BookmarkService'
import { readProgressService } from '../services/ReadProgressService'
import { behaviorService } from '../services/BehaviorService'
import { requireAuth } from '../plugins/auth'
import { prisma } from '../plugins/prisma'

const articleService = new ArticleService()
const bookmarkService = new BookmarkService()

const trackArticleEvent = async (
  userId: string,
  articleId: string,
  type:
    | 'ARTICLE_OPENED'
    | 'ARTICLE_PROGRESS'
    | 'ARTICLE_SAVED'
    | 'ARTICLE_UNSAVED'
    | 'ARTICLE_FAVORITED'
    | 'ARTICLE_UNFAVORITED',
  metadata?: Record<string, unknown>,
) => {
  const article = await prisma.article.findUnique({
    where: { id: articleId },
    select: { sourceId: true, category: true },
  })
  if (!article) return
  await behaviorService.track(userId, {
    type,
    articleId,
    sourceId: article.sourceId,
    category: article.category,
    metadata,
  })
}

const getArticlesSchema = z.object({
  category: z.string().trim().min(1).optional(),
  saved: z
    .string()
    .optional()
    .transform((value) => (value === 'true' ? true : value === 'false' ? false : undefined)),
  favorite: z
    .string()
    .optional()
    .transform((value) => (value === 'true' ? true : value === 'false' ? false : undefined)),
  unread: z
    .string()
    .optional()
    .transform((value) => (value === 'true' ? true : value === 'false' ? false : undefined)),
  feed: z.enum(FEED_MODE_VALUES).optional(),
  grouped: z
    .string()
    .optional()
    .transform((value) => (value === 'true' ? true : value === 'false' ? false : undefined)),
  sourceId: z.string().optional(),
  sort: z.enum(ARTICLE_SORT_VALUES).optional(),
  q: z.string().trim().min(1).optional(),
  page: z.coerce.number().min(1).optional(),
  limit: z.coerce.number().min(1).max(50).optional(),
})

const markReadSchema = z.object({
  read: z.boolean(),
})

const updateProgressSchema = z.object({
  progress: z.number().min(0).max(100),
})

const updateBookmarkNoteSchema = z.object({
  note: z.string().nullable(),
})

export const articleRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.get('/articles', async (request) => {
    const userId = request.userId
    const query = getArticlesSchema.parse(request.query)

    if (query.category) {
      await categoryService.assertCategorySlug(userId, query.category)
    }

    const result = await articleService.getArticles(userId, query)

    return { data: result.data, meta: result.meta }
  })

  app.get('/articles/:id', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const article = await articleService.getArticleById(userId, id)

    return { data: article }
  })

  app.post('/articles/:id/save', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const result = await articleService.saveArticle(userId, id)
    void trackArticleEvent(userId, id, 'ARTICLE_SAVED')
    return { data: result }
  })

  app.delete('/articles/:id/save', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const result = await articleService.unsaveArticle(userId, id)
    void trackArticleEvent(userId, id, 'ARTICLE_UNSAVED')
    return { data: result }
  })

  app.post('/articles/:id/favorite', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const result = await articleService.favoriteArticle(userId, id)
    void trackArticleEvent(userId, id, 'ARTICLE_FAVORITED')
    return { data: result }
  })

  app.delete('/articles/:id/favorite', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const result = await articleService.unfavoriteArticle(userId, id)
    void trackArticleEvent(userId, id, 'ARTICLE_UNFAVORITED')
    return { data: result }
  })

  app.patch('/articles/:id/read', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const { read } = markReadSchema.parse(request.body)
    const result = await bookmarkService.markAsRead(userId, id, read)

    return { data: result }
  })

  app.patch('/articles/:id/progress', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const { progress } = updateProgressSchema.parse(request.body)
    const result = await readProgressService.updateProgress(userId, id, progress)
    void trackArticleEvent(userId, id, 'ARTICLE_PROGRESS', { progress })
    return { data: result }
  })

  app.post('/articles/:id/opened', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const result = await readProgressService.markOpened(userId, id)
    void trackArticleEvent(userId, id, 'ARTICLE_OPENED')
    return { data: result }
  })

  app.patch('/articles/:id/note', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const { note } = updateBookmarkNoteSchema.parse(request.body)
    const result = await articleService.updateBookmarkNote(userId, id, note)

    return { data: result }
  })
}
