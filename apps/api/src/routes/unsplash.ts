import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { requireAuth } from '../plugins/auth'
import { unsplashService } from '../services/UnsplashService'

const searchQuerySchema = z.object({
  query: z.string().trim().min(1).max(120),
  page: z.coerce.number().int().min(1).max(50).optional().default(1),
  perPage: z.coerce.number().int().min(1).max(30).optional().default(20),
})

const trackDownloadSchema = z.object({
  downloadLocation: z.string().url().max(2000),
})

export const unsplashRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.get('/unsplash/search', async (request) => {
    const { query, page, perPage } = searchQuerySchema.parse(request.query)
    const data = await unsplashService.search(query, page, perPage)
    return {
      data,
      meta: {
        total: data.total,
        page: data.page,
        limit: data.perPage,
      },
    }
  })

  app.post('/unsplash/download', async (request) => {
    const { downloadLocation } = trackDownloadSchema.parse(request.body)
    await unsplashService.trackDownload(downloadLocation)
    return { data: { tracked: true } }
  })
}
