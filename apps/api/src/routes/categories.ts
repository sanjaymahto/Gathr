import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { categoryService } from '../services/CategoryService'
import { requireAuth } from '../plugins/auth'

const createCategorySchema = z.object({
  label: z.string().trim().min(2).max(48),
})

const updateCategorySchema = z.object({
  label: z.string().trim().min(2).max(48),
})

export const categoryRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.get('/categories', async (request) => {
    const userId = request.userId
    const categories = await categoryService.listCategories(userId)

    return { data: categories }
  })

  app.post('/categories', async (request, reply) => {
    const userId = request.userId
    const body = createCategorySchema.parse(request.body)
    const category = await categoryService.createCategory(userId, body)

    return reply.status(201).send({ data: category })
  })

  app.patch('/categories/:id', async (request) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    const body = updateCategorySchema.parse(request.body)
    const category = await categoryService.updateCategory(userId, id, body)

    return { data: category }
  })

  app.delete('/categories/:id', async (request, reply) => {
    const userId = request.userId
    const { id } = request.params as { id: string }
    await categoryService.deleteCategory(userId, id)

    return reply.status(204).send()
  })
}
