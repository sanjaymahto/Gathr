import Fastify from 'fastify'
import cors from '@fastify/cors'
import cookie from '@fastify/cookie'
import { env } from './config/env'
import { articleRoutes } from './routes/articles'
import { authRoutes } from './routes/auth'
import { bookmarkRoutes } from './routes/bookmarks'
import { sourceRoutes } from './routes/sources'
import { digestRoutes } from './routes/digests'
import { behaviorRoutes } from './routes/behavior'
import { categoryRoutes } from './routes/categories'
import { healthRoutes } from './routes/health'
import { userRoutes } from './routes/users'
import { mySpaceRoutes } from './routes/myspace'
import { profileRoutes } from './routes/profiles'
import { peopleRoutes } from './routes/people'
import { engagementRoutes } from './routes/engagement'
import { notificationRoutes } from './routes/notifications'
import { unsplashRoutes } from './routes/unsplash'
import { AppError } from './utils/errors'

// My Space cover images are sent as base64 data URLs (up to ~2MB binary → ~2.7MB encoded)
// plus article content, so the default 1MB Fastify limit is too small.
const BODY_LIMIT_BYTES = 20 * 1024 * 1024

const app = Fastify({ logger: true, bodyLimit: BODY_LIMIT_BYTES })

app.register(cors, {
  origin: (origin, callback) => {
    // Non-browser clients (curl, server-to-server) send no Origin
    if (!origin) {
      callback(null, true)
      return
    }
    if (env.corsOrigins.includes(origin)) {
      callback(null, true)
      return
    }
    callback(null, false)
  },
  credentials: true,
})

app.register(cookie)

app.decorateRequest('userId', '')

app.setErrorHandler((error, _request, reply) => {
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
    })
  }

  if (error instanceof Error && 'issues' in error) {
    return reply.status(400).send({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request',
        details: (error as { issues: unknown }).issues,
      },
    })
  }

  const statusCode =
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof (error as { statusCode: unknown }).statusCode === 'number'
      ? (error as { statusCode: number }).statusCode
      : undefined

  if (statusCode && statusCode >= 400 && statusCode < 500) {
    const code =
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      typeof (error as { code: unknown }).code === 'string'
        ? (error as { code: string }).code
        : 'BAD_REQUEST'

    return reply.status(statusCode).send({
      error: {
        code,
        message: error instanceof Error ? error.message : 'Bad request',
      },
    })
  }

  app.log.error(error)
  return reply.status(500).send({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Something went wrong',
    },
  })
})

app.register(healthRoutes, { prefix: '/api/v1' })
app.register(authRoutes, { prefix: '/api/v1' })
app.register(userRoutes, { prefix: '/api/v1' })
app.register(categoryRoutes, { prefix: '/api/v1' })
app.register(articleRoutes, { prefix: '/api/v1' })
app.register(bookmarkRoutes, { prefix: '/api/v1' })
app.register(mySpaceRoutes, { prefix: '/api/v1' })
app.register(profileRoutes, { prefix: '/api/v1' })
app.register(peopleRoutes, { prefix: '/api/v1' })
app.register(engagementRoutes, { prefix: '/api/v1' })
app.register(notificationRoutes, { prefix: '/api/v1' })
app.register(unsplashRoutes, { prefix: '/api/v1' })
app.register(sourceRoutes, { prefix: '/api/v1' })
app.register(digestRoutes, { prefix: '/api/v1' })
app.register(behaviorRoutes, { prefix: '/api/v1' })

const start = async () => {
  try {
    await app.listen({ port: env.apiPort, host: env.apiHost })
  } catch (error) {
    app.log.error(error)
    process.exit(1)
  }
}

start()
