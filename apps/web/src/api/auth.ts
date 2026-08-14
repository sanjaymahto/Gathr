import type {
  ApiSuccessResponse,
  AuthUserResponse,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  UpdatePreferencesRequest,
  UpdateProfileRequest,
  UserPreferencesResponse,
} from '@gathr/shared'
import { ApiClientError, apiClient } from './client'

export const authApi = {
  register: (body: RegisterRequest) =>
    apiClient<ApiSuccessResponse<AuthUserResponse>>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: LoginRequest) =>
    apiClient<ApiSuccessResponse<AuthUserResponse>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  logout: () =>
    apiClient<void>('/auth/logout', {
      method: 'POST',
    }),

  me: () => apiClient<ApiSuccessResponse<AuthUserResponse>>('/auth/me'),

  changePassword: (body: ChangePasswordRequest) =>
    apiClient<void>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  forgotPassword: (body: ForgotPasswordRequest) =>
    apiClient<ApiSuccessResponse<ForgotPasswordResponse>>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  resetPassword: (body: ResetPasswordRequest) =>
    apiClient<void>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateProfile: (body: UpdateProfileRequest) =>
    apiClient<ApiSuccessResponse<AuthUserResponse>>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  getPreferences: () =>
    apiClient<ApiSuccessResponse<UserPreferencesResponse>>('/users/me/preferences'),

  updatePreferences: (body: UpdatePreferencesRequest) =>
    apiClient<ApiSuccessResponse<UserPreferencesResponse>>('/users/me/preferences', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
}

export { ApiClientError }
