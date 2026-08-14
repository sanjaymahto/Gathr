import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { authService } from '../services/AuthService'
import { clearAuthCookie, requireAuth, setAuthCookie } from '../plugins/auth'

const authClientSchema = z.enum(['extension']).optional()

const registerSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  firstName: z.string().trim().min(1).max(64),
  lastName: z.string().trim().max(64).optional(),
  client: authClientSchema,
})

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(128),
  client: authClientSchema,
})

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
})

const forgotPasswordSchema = z.object({
  email: z.string().trim().email(),
})

const resetPasswordSchema = z.object({
  token: z.string().min(1).max(256),
  newPassword: z.string().min(8).max(128),
})

export const authRoutes = async (app: FastifyInstance) => {
  app.post('/auth/register', async (request, reply) => {
    const body = registerSchema.parse(request.body)
    const { client, ...registerInput } = body
    const user = await authService.register(registerInput)
    const token = await authService.createToken(user.id)
    setAuthCookie(reply, token)

    const data = client === 'extension' ? { ...user, token } : user
    return reply.status(201).send({ data })
  })

  app.post('/auth/login', async (request, reply) => {
    const body = loginSchema.parse(request.body)
    const { client, ...loginInput } = body
    const user = await authService.login(loginInput)
    const token = await authService.createToken(user.id)
    setAuthCookie(reply, token)

    const data = client === 'extension' ? { ...user, token } : user
    return { data }
  })

  app.post('/auth/logout', async (_request, reply) => {
    clearAuthCookie(reply)
    return reply.status(204).send()
  })

  app.get('/auth/me', { preHandler: requireAuth }, async (request) => {
    const user = await authService.getUserById(request.userId)
    return { data: user }
  })

  app.post('/auth/change-password', { preHandler: requireAuth }, async (request, reply) => {
    const body = changePasswordSchema.parse(request.body)
    await authService.changePassword({
      userId: request.userId,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
    })
    return reply.status(204).send()
  })

  app.post('/auth/forgot-password', async (request) => {
    const body = forgotPasswordSchema.parse(request.body)
    const data = await authService.requestPasswordReset(body.email)
    return { data }
  })

  app.post('/auth/reset-password', async (request, reply) => {
    const body = resetPasswordSchema.parse(request.body)
    await authService.resetPassword({
      token: body.token,
      newPassword: body.newPassword,
    })
    clearAuthCookie(reply)
    return reply.status(204).send()
  })
}
