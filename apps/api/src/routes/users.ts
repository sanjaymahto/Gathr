import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { MAX_AVATAR_IMAGE_LENGTH, MAX_BIO_LENGTH, MAX_INTERESTS } from '@gathr/shared'
import { requireAuth } from '../plugins/auth'
import { userService } from '../services/UserService'

const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(128),
  username: z.string().trim().min(1).max(32).optional(),
  bio: z.string().max(MAX_BIO_LENGTH).nullable().optional(),
  avatarUrl: z.string().max(MAX_AVATAR_IMAGE_LENGTH).nullable().optional(),
})

const updatePreferencesSchema = z
  .object({
    interestedCategories: z.array(z.string().trim().min(1).max(64)).max(MAX_INTERESTS).optional(),
    mutedKeywords: z.array(z.string().trim().min(2).max(64)).max(30).optional(),
    mutedSourceIds: z.array(z.string().trim().min(1)).max(100).optional(),
    completeOnboarding: z.boolean().optional(),
  })
  .refine(
    (body) =>
      body.interestedCategories !== undefined ||
      body.mutedKeywords !== undefined ||
      body.mutedSourceIds !== undefined ||
      body.completeOnboarding !== undefined,
    { message: 'At least one preference field is required' },
  )

export const userRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.get('/users/me', async (request) => {
    const user = await userService.getProfile(request.userId)
    return { data: user }
  })

  app.patch('/users/me', async (request) => {
    const body = updateProfileSchema.parse(request.body)
    const user = await userService.updateProfile(request.userId, body)
    return { data: user }
  })

  app.get('/users/me/preferences', async (request) => {
    const preferences = await userService.getPreferences(request.userId)
    return { data: preferences }
  })

  app.patch('/users/me/preferences', async (request) => {
    const body = updatePreferencesSchema.parse(request.body)
    const preferences = await userService.updatePreferences(request.userId, body)
    return { data: preferences }
  })
}
