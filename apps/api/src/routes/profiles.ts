import type { FastifyInstance } from 'fastify'
import { requireAuth } from '../plugins/auth'
import { followService } from '../services/FollowService'
import { profileService } from '../services/ProfileService'

export const profileRoutes = async (app: FastifyInstance) => {
  app.addHook('preHandler', requireAuth)

  app.get('/profiles/:username', async (request) => {
    const { username } = request.params as { username: string }
    const data = await profileService.getPublicProfile(username, request.userId)
    return { data }
  })

  app.get('/profiles/:username/articles/:id', async (request) => {
    const { username, id } = request.params as { username: string; id: string }
    const article = await profileService.getPublicArticle(username, id, request.userId)
    return { data: article }
  })

  app.post('/profiles/:username/follow', async (request) => {
    const { username } = request.params as { username: string }
    const data = await followService.followUser(request.userId, username)
    return { data }
  })

  app.delete('/profiles/:username/follow', async (request) => {
    const { username } = request.params as { username: string }
    const data = await followService.unfollowUser(request.userId, username)
    return { data }
  })

  app.get('/users/me/following', async (request) => {
    const data = await followService.listFollowing(request.userId)
    return { data }
  })
}
