import type { UserPreferencesResponse, UpdatePreferencesRequest } from '@gathr/shared'
import {
  MAX_AVATAR_IMAGE_LENGTH,
  MAX_BIO_LENGTH,
  MAX_INTERESTS,
  MAX_MUTED_KEYWORDS,
  MAX_MUTED_SOURCES,
  MIN_INTERESTS,
  normalizeInterestSlug,
  normalizeUsername,
  isValidUsername,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
} from '@gathr/shared'
import { prisma } from '../plugins/prisma'
import { toAuthUser } from './AuthService'
import { rankingService } from './RankingService'
import { AppError } from '../utils/errors'

const normalizeAvatarUrl = (value: string | null | undefined) => {
  if (value === undefined) return undefined
  if (value === null) return null

  const trimmed = value.trim()
  if (!trimmed) return null

  if (trimmed.length > MAX_AVATAR_IMAGE_LENGTH) {
    throw new AppError('VALIDATION_ERROR', 'Profile photo is too large', 400)
  }

  const isDataUrl = trimmed.startsWith('data:image/')
  const isHttpUrl = /^https?:\/\//i.test(trimmed)

  if (!isDataUrl && !isHttpUrl) {
    throw new AppError(
      'VALIDATION_ERROR',
      'Profile photo must be a URL or uploaded image',
      400,
    )
  }

  return trimmed
}

export class UserService {
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw new AppError('NOT_FOUND', 'User not found', 404)
    }
    return toAuthUser(user)
  }

  async updateProfile(
    userId: string,
    input: {
      name: string
      username?: string | null
      bio?: string | null
      avatarUrl?: string | null
    },
  ) {
    const name = input.name.trim()
    if (name.length < 1) {
      throw new AppError('VALIDATION_ERROR', 'Name is required', 400)
    }

    const data: {
      name: string
      username?: string | null
      bio?: string | null
      avatarUrl?: string | null
    } = { name }

    if (input.username !== undefined) {
      if (input.username === null || input.username.trim() === '') {
        throw new AppError('VALIDATION_ERROR', 'Username cannot be empty', 400)
      }

      const username = normalizeUsername(input.username)

      if (!isValidUsername(username)) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Username must be ${USERNAME_MIN_LENGTH}–${USERNAME_MAX_LENGTH} characters and use only lowercase letters, numbers, and underscores`,
          400,
        )
      }

      const existing = await prisma.user.findFirst({
        where: {
          username,
          NOT: { id: userId },
        },
        select: { id: true },
      })

      if (existing) {
        throw new AppError('CONFLICT', 'Username is already taken', 409)
      }

      data.username = username
    }

    if (input.bio !== undefined) {
      const bio = input.bio?.trim() ?? ''
      if (bio.length > MAX_BIO_LENGTH) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Bio must be ${MAX_BIO_LENGTH} characters or fewer`,
          400,
        )
      }
      data.bio = bio.length > 0 ? bio : null
    }

    if (input.avatarUrl !== undefined) {
      data.avatarUrl = normalizeAvatarUrl(input.avatarUrl) ?? null
    }

    try {
      const user = await prisma.user.update({
        where: { id: userId },
        data,
      })
      return toAuthUser(user)
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code: string }).code === 'P2002'
      ) {
        throw new AppError('CONFLICT', 'Username is already taken', 409)
      }
      throw error
    }
  }

  async getPreferences(userId: string): Promise<UserPreferencesResponse> {
    const preferences = await prisma.userPreference.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        interestedCategories: [],
        mutedKeywords: [],
        mutedSourceIds: [],
      },
    })

    return {
      interestedCategories: preferences.interestedCategories,
      mutedKeywords: preferences.mutedKeywords,
      mutedSourceIds: preferences.mutedSourceIds,
    }
  }

  async updatePreferences(
    userId: string,
    input: UpdatePreferencesRequest,
  ): Promise<UserPreferencesResponse> {
    const existing = await prisma.userPreference.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        interestedCategories: [],
        mutedKeywords: [],
        mutedSourceIds: [],
      },
    })

    const data: {
      interestedCategories?: string[]
      mutedKeywords?: string[]
      mutedSourceIds?: string[]
    } = {}

    if (input.interestedCategories !== undefined) {
      const normalized = input.interestedCategories
        .map((value) => normalizeInterestSlug(value))
        .filter((value): value is string => Boolean(value))

      const uniqueCategories = [...new Set(normalized)]

      if (uniqueCategories.length > MAX_INTERESTS) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Select at most ${MAX_INTERESTS} interests`,
          400,
        )
      }

      const invalid = input.interestedCategories
        .map((value) => value.trim())
        .filter(Boolean)
        .filter((value) => !normalizeInterestSlug(value))

      if (invalid.length > 0) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Invalid interest topics: ${invalid.join(', ')}`,
          400,
        )
      }

      if (input.completeOnboarding && uniqueCategories.length < MIN_INTERESTS) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Select at least ${MIN_INTERESTS} interests to continue`,
          400,
        )
      }

      data.interestedCategories = uniqueCategories
    } else if (input.completeOnboarding && existing.interestedCategories.length < MIN_INTERESTS) {
      throw new AppError(
        'VALIDATION_ERROR',
        `Select at least ${MIN_INTERESTS} interests to continue`,
        400,
      )
    }

    if (input.mutedKeywords !== undefined) {
      const keywords = [
        ...new Set(
          input.mutedKeywords
            .map((value) => value.trim().toLowerCase())
            .filter((value) => value.length >= 2 && value.length <= 64),
        ),
      ]
      if (keywords.length > MAX_MUTED_KEYWORDS) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Mute at most ${MAX_MUTED_KEYWORDS} keywords`,
          400,
        )
      }
      data.mutedKeywords = keywords
    }

    if (input.mutedSourceIds !== undefined) {
      const sourceIds = [...new Set(input.mutedSourceIds.filter(Boolean))]
      if (sourceIds.length > MAX_MUTED_SOURCES) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Mute at most ${MAX_MUTED_SOURCES} sources`,
          400,
        )
      }

      if (sourceIds.length > 0) {
        const owned = await prisma.source.count({
          where: { userId, id: { in: sourceIds } },
        })
        if (owned !== sourceIds.length) {
          throw new AppError('VALIDATION_ERROR', 'One or more muted sources are invalid', 400)
        }
      }

      data.mutedSourceIds = sourceIds
    }

    const preferences = await prisma.userPreference.update({
      where: { userId },
      data,
    })

    if (input.completeOnboarding) {
      await prisma.user.update({
        where: { id: userId },
        data: { onboardingCompletedAt: new Date() },
      })
    }

    if (input.interestedCategories !== undefined) {
      void rankingService.rerankUserArticles(userId).catch(() => {
        // Non-blocking: preference save should still succeed
      })
    }

    return {
      interestedCategories: preferences.interestedCategories,
      mutedKeywords: preferences.mutedKeywords,
      mutedSourceIds: preferences.mutedSourceIds,
    }
  }
}

export const userService = new UserService()
