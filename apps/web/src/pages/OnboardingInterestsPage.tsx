import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { MIN_INTERESTS } from '@gathr/shared'
import { InterestPicker } from '../components/auth/InterestPicker'
import { authApi } from '../api/auth'
import { ApiClientError } from '../api/client'
import { useAuthStore } from '../stores/authStore'
import { GathrLogo } from '../components/brand/GathrLogo'
import { ThemeToggle } from '../components/layout/ThemeToggle'

export const OnboardingInterestsPage = () => {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const refreshMe = useAuthStore((state) => state.refreshMe)
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (user?.onboardingCompletedAt) {
    return <Navigate to="/" replace />
  }

  const handleContinue = async () => {
    setError(null)

    if (selected.length < MIN_INTERESTS) {
      setError(`Select at least ${MIN_INTERESTS} interests to continue`)
      return
    }

    setIsSubmitting(true)

    try {
      await authApi.updatePreferences({
        interestedCategories: selected,
        completeOnboarding: true,
      })
      await refreshMe()
      navigate('/', { replace: true })
    } catch (err) {
      const message =
        err instanceof ApiClientError ? err.message : 'Unable to save interests. Please try again.'
      setError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-3xl space-y-8">
        <div className="space-y-3 text-center">
          <div className="flex justify-center">
            <GathrLogo className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-accent">
            What are you interested in?
          </h1>
          <p className="text-sm text-accent-muted">
            Choose from a wide range of topics — or add your own — so Gathr can rank your feed
            around what matters to you.
          </p>
        </div>

        <InterestPicker selected={selected} onChange={setSelected} minRequired={MIN_INTERESTS} />

        {error && (
          <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger-text" role="alert">
            {error}
          </p>
        )}

        <button
          type="button"
          aria-label="Continue to Gathr"
          tabIndex={0}
          disabled={isSubmitting || selected.length < MIN_INTERESTS}
          onClick={handleContinue}
          className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-medium text-on-accent transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? 'Saving…' : 'Continue'}
        </button>
      </div>
    </div>
  )
}
