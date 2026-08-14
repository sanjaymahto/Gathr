import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { requireAuth } from '../plugins/auth'
import { mySpaceService } from '../services/MySpaceService'

const createSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  category: z.string().trim().min(1).optional(),
  coverImage: z.string().nullable().optional(),
})

const updateSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    content: z.string().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    coverImage: z.string().nullable().optional(),
  })
  .refine(
    (value) =>
      value.title !== undefined ||
      value.content !== undefined ||
      value.category !== undefined ||
      value.coverImage !== undefined,
    {
      message: 'At least one field is required',
    },
  )

export const mySpaceRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.get('/my-space', async (request) => {
    const articles = await mySpaceService.listArticles(request.userId)
    return { data: articles }
  })

  app.get('/my-space/:id', async (request) => {
    const { id } = request.params as { id: string }
    const article = await mySpaceService.getArticle(request.userId, id)
    return { data: article }
  })

  app.post('/my-space', async (request) => {
    const body = createSchema.parse(request.body)
    const article = await mySpaceService.createArticle(request.userId, body)
    return { data: article }
  })

  app.patch('/my-space/:id', async (request) => {
    const { id } = request.params as { id: string }
    const body = updateSchema.parse(request.body)
    const article = await mySpaceService.updateArticle(request.userId, id, body)
    return { data: article }
  })

  app.post('/my-space/:id/publish', async (request) => {
    const { id } = request.params as { id: string }
    const article = await mySpaceService.publishArticle(request.userId, id)
    return { data: article }
  })

  app.post('/my-space/:id/unpublish', async (request) => {
    const { id } = request.params as { id: string }
    const article = await mySpaceService.unpublishArticle(request.userId, id)
    return { data: article }
  })

  app.delete('/my-space/:id', async (request) => {
    const { id } = request.params as { id: string }
    const result = await mySpaceService.deleteArticle(request.userId, id)
    return { data: result }
  })
}
