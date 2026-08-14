import type { FastifyInstance } from 'fastify'
import { KnownCategorySlug } from '@gathr/shared'
import { z } from 'zod'
import { categoryService } from '../services/CategoryService'
import { BookmarkService } from '../services/BookmarkService'
import { requireAuth } from '../plugins/auth'

const bookmarkService = new BookmarkService()

const bookmarkUrlSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .transform((value) => (/^https?:\/\//i.test(value) ? value : `https://${value}`))
    .pipe(z.string().url()),
  category: z.string().trim().min(1).optional(),
})

export const bookmarkRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.post('/bookmarks', async (request) => {
    const userId = request.userId
    const { url, category } = bookmarkUrlSchema.parse(request.body)

    if (category) {
      await categoryService.assertCategorySlug(userId, category)
    }

    const result = await bookmarkService.bookmarkUrl(
      userId,
      url,
      category ?? KnownCategorySlug.GENERAL,
    )

    return { data: result }
  })
}
