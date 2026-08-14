import type { FastifyInstance } from 'fastify'
import {
  ARTICLE_TTL_VALUES,
  EXTRACTION_MODE_VALUES,
  SOURCE_STATUS_VALUES,
  SOURCE_TYPE_VALUES,
} from '@gathr/shared'
import { z } from 'zod'
import { categoryService } from '../services/CategoryService'
import { SourceService } from '../services/SourceService'
import { behaviorService } from '../services/BehaviorService'
import { requireAuth } from '../plugins/auth'

const sourceService = new SourceService()

const previewSchema = z.object({
  url: z.string().url(),
})

const articleTtlSchema = z
  .number()
  .refine((value) => (ARTICLE_TTL_VALUES as readonly number[]).includes(value))
  .optional()

const articleTtlUpdateSchema = z
  .union([
    z.null(),
    z.number().refine((value) => (ARTICLE_TTL_VALUES as readonly number[]).includes(value)),
  ])
  .optional()

const createSourceSchema = z.object({
  name: z.string().min(1),
  type: z.enum(SOURCE_TYPE_VALUES),
  url: z.string().url(),
  rssUrl: z.string().url().optional(),
  category: z.string().trim().min(1).optional(),
  fetchFrequency: z.number().min(15).optional(),
  articleTtlDays: articleTtlSchema,
  extractionMode: z.enum(EXTRACTION_MODE_VALUES).optional(),
})

const updateSourceSchema = z.object({
  name: z.string().min(1).optional(),
  category: z.string().trim().min(1).optional(),
  fetchFrequency: z.number().min(15).optional(),
  articleTtlDays: articleTtlUpdateSchema,
  status: z.enum(SOURCE_STATUS_VALUES).optional(),
  extractionMode: z.enum(EXTRACTION_MODE_VALUES).optional(),
  boost: z.union([z.literal(0), z.literal(1)]).optional(),
})

export const sourceRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.get('/sources', async (request) => {
    const userId = request.userId
    const sources = await sourceService.listSources(userId)

    return { data: sources }
  })

  app.post('/sources/preview', async (request) => {
    const body = previewSchema.parse(request.body)
    const preview = await sourceService.previewSource(body.url)

    return { data: preview }
  })

  app.post('/sources', async (request, reply) => {
    const userId = request.userId
    const body = createSourceSchema.parse(request.body)

    if (body.category) {
      await categoryService.assertCategorySlug(userId, body.category)
    }

    const source = await sourceService.createSource(userId, body)

    await behaviorService.track(userId, {
      type: 'SOURCE_ADDED',
      sourceId: source.id,
      category: source.category ?? undefined,
    })

    return reply.status(201).send({ data: source })
  })

  app.patch('/sources/:id', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const body = updateSourceSchema.parse(request.body)

    if (body.category) {
      await categoryService.assertCategorySlug(userId, body.category)
    }

    const source = await sourceService.updateSource(userId, id, body)

    return { data: source }
  })

  app.delete('/sources/:id', async (request, reply) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    await sourceService.deleteSource(userId, id)

    return reply.status(204).send()
  })

  app.post('/sources/:id/refresh', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const source = await sourceService.refreshSource(userId, id)

    return { data: source }
  })
}
