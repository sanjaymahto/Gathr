import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { NOTIFICATION_LIST_LIMIT, NOTIFICATION_LIST_MAX_LIMIT } from '@gathr/shared'
import { requireAuth } from '../plugins/auth'
import { notificationService } from '../services/NotificationService'

const listQuerySchema = z.object({
  cursor: z.string().cuid().optional(),
  limit: z.coerce.number().int().min(1).max(NOTIFICATION_LIST_MAX_LIMIT).optional(),
})

export const notificationRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.get('/notifications', async (request) => {
    const query = listQuerySchema.parse(request.query)
    const data = await notificationService.list(request.userId, {
      cursor: query.cursor,
      limit: query.limit ?? NOTIFICATION_LIST_LIMIT,
    })
    return { data }
  })

  app.get('/notifications/unread-count', async (request) => {
    const data = await notificationService.unreadCount(request.userId)
    return { data }
  })

  app.post('/notifications/read-all', async (request) => {
    const data = await notificationService.markAllRead(request.userId)
    return { data }
  })

  app.delete('/notifications', async (request) => {
    const data = await notificationService.clearAll(request.userId)
    return { data }
  })

  app.post('/notifications/:id/read', async (request) => {
    const { id } = request.params as { id: string }
    const data = await notificationService.markRead(request.userId, id)
    return { data }
  })
}
