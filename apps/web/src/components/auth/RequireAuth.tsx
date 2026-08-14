import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'
import { setUnauthorizedHandler } from '../../api/client'

type RequireAuthProps = {
  children: ReactNode
  requireOnboardingComplete?: boolean
}

export const RequireAuth = ({
  children,
  requireOnboardingComplete = true,
}: RequireAuthProps) => {
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const isLoading = useAuthStore((state) => state.isLoading)
  const isInitialized = useAuthStore((state) => state.isInitialized)
  const initialize = useAuthStore((state) => state.initialize)
  const clearSession = useAuthStore((state) => state.clearSession)

  useEffect(() => {
    if (!isInitialized) {
      void initialize()
    }
  }, [initialize, isInitialized])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
    })
    return () => setUnauthorizedHandler(null)
  }, [clearSession])

  if (!isInitialized || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface text-sm text-accent-muted">
        Loading…
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (requireOnboardingComplete && !user.onboardingCompletedAt) {
    return <Navigate to="/onboarding/interests" replace />
  }

  return <>{children}</>
}

type PublicOnlyProps = {
  children: ReactNode
}

export const PublicOnly = ({ children }: PublicOnlyProps) => {
  const user = useAuthStore((state) => state.user)
  const isLoading = useAuthStore((state) => state.isLoading)
  const isInitialized = useAuthStore((state) => state.isInitialized)
  const initialize = useAuthStore((state) => state.initialize)

  useEffect(() => {
    if (!isInitialized) {
      void initialize()
    }
  }, [initialize, isInitialized])

  if (!isInitialized || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface text-sm text-accent-muted">
        Loading…
      </div>
    )
  }

  if (user) {
    if (!user.onboardingCompletedAt) {
      return <Navigate to="/onboarding/interests" replace />
    }
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
