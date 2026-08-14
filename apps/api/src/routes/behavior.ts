import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { requireAuth } from '../plugins/auth'
import { behaviorService } from '../services/BehaviorService'
import { rankingService } from '../services/RankingService'

const EVENT_TYPES = [
  'ARTICLE_OPENED',
  'ARTICLE_PROGRESS',
  'ARTICLE_SAVED',
  'ARTICLE_UNSAVED',
  'ARTICLE_FAVORITED',
  'ARTICLE_UNFAVORITED',
  'SEARCH',
  'SOURCE_ADDED',
] as const

const trackSchema = z.object({
  type: z.enum(EVENT_TYPES),
  articleId: z.string().optional(),
  sourceId: z.string().optional(),
  category: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
})

export const behaviorRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.post('/events', async (request, reply) => {
    const body = trackSchema.parse(request.body)
    await behaviorService.track(request.userId, body)
    return reply.status(204).send()
  })

  app.get('/behavior/profile', async (request) => {
    const data = await behaviorService.getProfile(request.userId)
    return { data }
  })

  app.post('/behavior/refresh', async (request) => {
    const data = await behaviorService.refreshProfile(request.userId)
    void rankingService.rerankUserArticles(request.userId).catch(() => undefined)
    return { data }
  })
}
