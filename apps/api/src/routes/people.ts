import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import {
  DEFAULT_PEOPLE_SEARCH_LIMIT,
  DEFAULT_SUGGESTED_WRITERS_LIMIT,
  MAX_PEOPLE_SEARCH_LIMIT,
  MAX_SUGGESTED_WRITERS_LIMIT,
} from '@gathr/shared'
import { requireAuth } from '../plugins/auth'
import { peopleService } from '../services/PeopleService'

const searchSchema = z.object({
  q: z.string().trim().max(100).default(''),
  limit: z.coerce.number().int().min(1).max(MAX_PEOPLE_SEARCH_LIMIT).optional(),
})

const suggestionsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_SUGGESTED_WRITERS_LIMIT).optional(),
})

export const peopleRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.get('/people/search', async (request) => {
    const query = searchSchema.parse(request.query)
    const data = await peopleService.searchPeople(
      request.userId,
      query.q,
      query.limit ?? DEFAULT_PEOPLE_SEARCH_LIMIT,
    )
    return { data }
  })

  app.get('/people/suggestions', async (request) => {
    const query = suggestionsSchema.parse(request.query)
    const data = await peopleService.suggestWriters(
      request.userId,
      query.limit ?? DEFAULT_SUGGESTED_WRITERS_LIMIT,
    )
    return { data }
  })
}
