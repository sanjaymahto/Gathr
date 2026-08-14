import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { requireAuth } from '../plugins/auth'
import { digestService } from '../services/DigestService'

export const digestRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.get('/digests/today', async (request) => {
    const query = z
      .object({ limit: z.coerce.number().min(1).max(20).optional() })
      .parse(request.query)
    const data = await digestService.getTodayDigest(request.userId, query.limit ?? 8)
    return { data }
  })
}
