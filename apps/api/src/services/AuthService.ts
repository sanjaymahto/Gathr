import { createHash, randomBytes } from 'crypto'
import bcrypt from 'bcryptjs'
import { SignJWT, jwtVerify } from 'jose'
import type { AuthUserResponse, ForgotPasswordResponse } from '@gathr/shared'
import { env } from '../config/env'
import { prisma } from '../plugins/prisma'
import { categoryService } from './CategoryService'
import { AppError } from '../utils/errors'

const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000

const getJwtSecret = () => new TextEncoder().encode(env.jwtSecret)

const hashResetToken = (token: string) =>
  createHash('sha256').update(token).digest('hex')

const parseExpiresInSeconds = (value: string): number => {
  const match = value.trim().match(/^(\d+)([smhd])?$/i)
  if (!match) return 60 * 60 * 24 * 7

  const amount = Number(match[1])
  const unit = (match[2] ?? 's').toLowerCase()

  if (unit === 'm') return amount * 60
  if (unit === 'h') return amount * 60 * 60
  if (unit === 'd') return amount * 60 * 60 * 24
  return amount
}

export const toAuthUser = (user: {
  id: string
  email: string
  username: string | null
  name: string | null
  bio: string | null
  avatarUrl: string | null
  onboardingCompletedAt: Date | null
}): AuthUserResponse => ({
  id: user.id,
  email: user.email,
  username: user.username,
  name: user.name,
  bio: user.bio,
  avatarUrl: user.avatarUrl,
  onboardingCompletedAt: user.onboardingCompletedAt?.toISOString() ?? null,
})

export class AuthService {
  async register(input: {
    email: string
    password: string
    firstName: string
    lastName?: string
  }) {
    const email = input.email.trim().toLowerCase()
    const existing = await prisma.user.findUnique({ where: { email } })

    if (existing) {
      throw new AppError('CONFLICT', 'An account with this email already exists', 409)
    }

    const passwordHash = await bcrypt.hash(input.password, 10)
    const name = [input.firstName.trim(), input.lastName?.trim()]
      .filter(Boolean)
      .join(' ')

    const user = await prisma.user.create({
      data: {
        email,
        name: name || null,
        passwordHash,
        preferences: {
          create: {
            interestedCategories: [],
          },
        },
      },
    })

    await categoryService.ensureDefaultCategories(user.id)

    return toAuthUser(user)
  }

  async login(input: { email: string; password: string }) {
    const email = input.email.trim().toLowerCase()
    const user = await prisma.user.findUnique({ where: { email } })

    if (!user) {
      throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401)
    }

    const isValid = await bcrypt.compare(input.password, user.passwordHash)
    if (!isValid) {
      throw new AppError('UNAUTHORIZED', 'Invalid email or password', 401)
    }

    return toAuthUser(user)
  }

  async getUserById(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw new AppError('UNAUTHORIZED', 'Not authenticated', 401)
    }
    return toAuthUser(user)
  }

  async changePassword(input: {
    userId: string
    currentPassword: string
    newPassword: string
  }) {
    const user = await prisma.user.findUnique({ where: { id: input.userId } })
    if (!user) {
      throw new AppError('UNAUTHORIZED', 'Not authenticated', 401)
    }

    const isValid = await bcrypt.compare(input.currentPassword, user.passwordHash)
    if (!isValid) {
      throw new AppError('VALIDATION_ERROR', 'Current password is incorrect', 400)
    }

    if (input.currentPassword === input.newPassword) {
      throw new AppError('VALIDATION_ERROR', 'New password must be different from the current password', 400)
    }

    const passwordHash = await bcrypt.hash(input.newPassword, 10)
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    })
  }

  async requestPasswordReset(email: string): Promise<ForgotPasswordResponse> {
    const normalizedEmail = email.trim().toLowerCase()
    const message =
      'If an account exists for that email, you will receive password reset instructions shortly.'

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (!user) {
      return { message }
    }

    const rawToken = randomBytes(32).toString('hex')
    const tokenHash = hashResetToken(rawToken)
    const expiresAt = new Date(Date.now() + PASSWORD_RESET_TTL_MS)

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    })

    const resetUrl = `${env.appUrl.replace(/\/$/, '')}/reset-password?token=${rawToken}`

    // Email delivery is not wired yet; log the link for local/dev use.
    console.info(`[password-reset] ${normalizedEmail}: ${resetUrl}`)

    if (!env.isProduction) {
      return { message, devResetUrl: resetUrl }
    }

    return { message }
  }

  async resetPassword(input: { token: string; newPassword: string }) {
    const tokenHash = hashResetToken(input.token)
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    })

    if (!resetToken || resetToken.usedAt || resetToken.expiresAt.getTime() < Date.now()) {
      throw new AppError('VALIDATION_ERROR', 'This reset link is invalid or has expired', 400)
    }

    const passwordHash = await bcrypt.hash(input.newPassword, 10)

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetToken.updateMany({
        where: {
          userId: resetToken.userId,
          usedAt: null,
          id: { not: resetToken.id },
        },
        data: { usedAt: new Date() },
      }),
    ])
  }

  async createToken(userId: string) {
    const expiresInSeconds = parseExpiresInSeconds(env.jwtExpiresIn)

    return new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime(`${expiresInSeconds}s`)
      .sign(getJwtSecret())
  }

  async verifyToken(token: string): Promise<string> {
    try {
      const { payload } = await jwtVerify(token, getJwtSecret())
      const userId = typeof payload.sub === 'string' ? payload.sub : null

      if (!userId) {
        throw new AppError('UNAUTHORIZED', 'Not authenticated', 401)
      }

      return userId
    } catch (error) {
      if (error instanceof AppError) throw error
      throw new AppError('UNAUTHORIZED', 'Not authenticated', 401)
    }
  }

  getCookieMaxAgeSeconds() {
    return parseExpiresInSeconds(env.jwtExpiresIn)
  }
}

export const authService = new AuthService()
