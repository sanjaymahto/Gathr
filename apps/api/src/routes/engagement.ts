import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { MAX_CLAPS_PER_USER, MAX_COMMENT_LENGTH } from '@gathr/shared'
import { requireAuth } from '../plugins/auth'
import { engagementService } from '../services/EngagementService'

const clapSchema = z.object({
  count: z.number().int().min(1).max(MAX_CLAPS_PER_USER).optional(),
})

const createCommentSchema = z.object({
  body: z.string().min(1).max(MAX_COMMENT_LENGTH),
  parentId: z.string().cuid().nullable().optional(),
})

const updateCommentSchema = z.object({
  body: z.string().min(1).max(MAX_COMMENT_LENGTH),
})

export const engagementRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.get('/published-articles/:id/claps', async (request) => {
    const { id } = request.params as { id: string }
    const data = await engagementService.getClapState(request.userId, id)
    return { data }
  })

  app.post('/published-articles/:id/claps', async (request) => {
    const { id } = request.params as { id: string }
    const body = clapSchema.parse(request.body ?? {})
    const data = await engagementService.clapArticle(request.userId, id, body.count)
    return { data }
  })

  app.delete('/published-articles/:id/claps', async (request) => {
    const { id } = request.params as { id: string }
    const data = await engagementService.unclapArticle(request.userId, id)
    return { data }
  })

  app.get('/published-articles/:id/comments', async (request) => {
    const { id } = request.params as { id: string }
    const data = await engagementService.listComments(request.userId, id)
    return { data }
  })

  app.post('/published-articles/:id/comments', async (request) => {
    const { id } = request.params as { id: string }
    const body = createCommentSchema.parse(request.body)
    const data = await engagementService.createComment(request.userId, id, body)
    return { data }
  })

  app.patch('/published-articles/:id/comments/:commentId', async (request) => {
    const { id, commentId } = request.params as { id: string; commentId: string }
    const body = updateCommentSchema.parse(request.body)
    const data = await engagementService.updateComment(request.userId, id, commentId, body)
    return { data }
  })

  app.delete('/published-articles/:id/comments/:commentId', async (request) => {
    const { id, commentId } = request.params as { id: string; commentId: string }
    const data = await engagementService.deleteComment(request.userId, id, commentId)
    return { data }
  })

  app.post('/published-articles/:id/comments/:commentId/likes', async (request) => {
    const { id, commentId } = request.params as { id: string; commentId: string }
    const data = await engagementService.likeComment(request.userId, id, commentId)
    return { data }
  })

  app.delete('/published-articles/:id/comments/:commentId/likes', async (request) => {
    const { id, commentId } = request.params as { id: string; commentId: string }
    const data = await engagementService.unlikeComment(request.userId, id, commentId)
    return { data }
  })
}
