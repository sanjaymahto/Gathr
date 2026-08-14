export const AUTH_COOKIE_NAME = 'gathr_session'

export type AuthUserResponse = {
  id: string
  email: string
  username: string | null
  name: string | null
  bio: string | null
  avatarUrl: string | null
  onboardingCompletedAt: string | null
}

export type UserPreferencesResponse = {
  interestedCategories: string[]
  mutedKeywords: string[]
  mutedSourceIds: string[]
}

export type AuthClient = 'extension'

export type RegisterRequest = {
  email: string
  password: string
  firstName: string
  lastName?: string
  /** When set to `extension`, login/register responses include a JWT for Bearer auth. */
  client?: AuthClient
}

export type LoginRequest = {
  email: string
  password: string
  /** When set to `extension`, login/register responses include a JWT for Bearer auth. */
  client?: AuthClient
}

export type AuthUserWithTokenResponse = AuthUserResponse & {
  token: string
}

export type UpdateProfileRequest = {
  name: string
  username?: string | null
  bio?: string | null
  avatarUrl?: string | null
}

export type UpdatePreferencesRequest = {
  interestedCategories?: string[]
  mutedKeywords?: string[]
  mutedSourceIds?: string[]
  completeOnboarding?: boolean
}

export type ChangePasswordRequest = {
  currentPassword: string
  newPassword: string
}

export type ForgotPasswordRequest = {
  email: string
}

export type ForgotPasswordResponse = {
  message: string
  /** Present only in non-production when a matching account exists (local testing). */
  devResetUrl?: string
}

export type ResetPasswordRequest = {
  token: string
  newPassword: string
}
