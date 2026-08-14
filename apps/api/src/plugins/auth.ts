import type { FastifyReply, FastifyRequest } from 'fastify'
import { AUTH_COOKIE_NAME } from '@gathr/shared'
import { env } from '../config/env'
import { authService } from '../services/AuthService'
import { AppError } from '../utils/errors'

declare module 'fastify' {
  interface FastifyRequest {
    userId: string
  }
}

export const setAuthCookie = (reply: FastifyReply, token: string) => {
  reply.setCookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    maxAge: authService.getCookieMaxAgeSeconds(),
  })
}

export const clearAuthCookie = (reply: FastifyReply) => {
  reply.clearCookie(AUTH_COOKIE_NAME, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
  })
}

const getBearerToken = (request: FastifyRequest): string | null => {
  const header = request.headers.authorization
  if (!header || typeof header !== 'string') return null
  const [scheme, token] = header.split(' ')
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null
  return token
}

export const requireAuth = async (request: FastifyRequest) => {
  const token = getBearerToken(request) ?? request.cookies[AUTH_COOKIE_NAME]
  if (!token) {
    throw new AppError('UNAUTHORIZED', 'Not authenticated', 401)
  }

  request.userId = await authService.verifyToken(token)
}
