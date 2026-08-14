import { create } from 'zustand'
import type { AuthUserResponse, LoginRequest, RegisterRequest } from '@gathr/shared'
import { authApi } from '../api/auth'
import { ApiClientError } from '../api/client'
import { resetSessionState } from '../lib/resetSessionState'

type AuthState = {
  user: AuthUserResponse | null
  isLoading: boolean
  isInitialized: boolean
  initialize: () => Promise<void>
  login: (input: LoginRequest) => Promise<AuthUserResponse>
  register: (input: RegisterRequest) => Promise<AuthUserResponse>
  logout: () => Promise<void>
  refreshMe: () => Promise<AuthUserResponse | null>
  setUser: (user: AuthUserResponse | null) => void
  clearSession: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isInitialized: false,

  setUser: (user) => set({ user }),

  clearSession: () => {
    resetSessionState()
    set({ user: null })
  },

  initialize: async () => {
    set({ isLoading: true })
    try {
      const response = await authApi.me()
      set({ user: response.data, isLoading: false, isInitialized: true })
    } catch (error) {
      if (error instanceof ApiClientError && error.code === 'UNAUTHORIZED') {
        set({ user: null, isLoading: false, isInitialized: true })
        return
      }
      set({ user: null, isLoading: false, isInitialized: true })
    }
  },

  login: async (input) => {
    const response = await authApi.login(input)
    resetSessionState()
    set({ user: response.data })
    return response.data
  },

  register: async (input) => {
    const response = await authApi.register(input)
    resetSessionState()
    set({ user: response.data })
    return response.data
  },

  logout: async () => {
    try {
      await authApi.logout()
    } finally {
      resetSessionState()
      set({ user: null })
    }
  },

  refreshMe: async () => {
    try {
      const response = await authApi.me()
      set({ user: response.data })
      return response.data
    } catch {
      resetSessionState()
      set({ user: null })
      return null
    }
  },
}))
