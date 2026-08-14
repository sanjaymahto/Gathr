import type { FastifyInstance } from 'fastify'
import IORedis from 'ioredis'
import { env } from '../config/env'
import { prisma } from '../plugins/prisma'

export const healthRoutes = async (app: FastifyInstance) => {
  app.get('/health', async () => {
    let db: 'connected' | 'disconnected' = 'disconnected'
    let redis: 'connected' | 'disconnected' = 'disconnected'

    try {
      await prisma.$queryRaw`SELECT 1`
      db = 'connected'
    } catch {
      db = 'disconnected'
    }

    try {
      const client = new IORedis(env.redisUrl, {
        maxRetriesPerRequest: 1,
        connectTimeout: 2000,
      })
      await client.ping()
      await client.quit()
      redis = 'connected'
    } catch {
      redis = 'disconnected'
    }

    return {
      status: db === 'connected' ? 'ok' : 'degraded',
      db,
      redis,
    }
  })
}
