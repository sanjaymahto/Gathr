import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiClientError } from '../api/client'
import { useAuthStore } from '../stores/authStore'
import { AuthLayout } from '../components/auth/AuthLayout'
import { LampRevealScene } from '../components/auth/LampRevealScene'
import { PasswordVisibilityToggle } from '../components/auth/PasswordVisibilityToggle'
import { SocialAuthPlaceholders } from '../components/auth/SocialAuthPlaceholders'

export const LoginPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const login = useAuthStore((state) => state.login)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const passwordResetSuccess =
    (location.state as { passwordReset?: boolean } | null)?.passwordReset === true

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      const user = await login({ email, password })
      if (!user.onboardingCompletedAt) {
        navigate('/onboarding/interests', { replace: true })
        return
      }
      navigate('/', { replace: true })
    } catch (err) {
      const message =
        err instanceof ApiClientError ? err.message : 'Unable to sign in. Please try again.'
      setError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <LampRevealScene>
      <AuthLayout
        className="!bg-transparent"
        title="Log in"
        subtitle={
          <>
            New to Gathr?{' '}
            <Link to="/signup" className="text-violet-400 hover:text-violet-300" tabIndex={0}>
              Create an account
            </Link>
          </>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="sr-only">Email</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              placeholder="Email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="neo-inset neo-focus w-full rounded-xl px-4 py-3.5 text-sm text-white outline-none placeholder:text-zinc-500"
              aria-label="Email"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="sr-only">Password</span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                required
                placeholder="Password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="neo-inset neo-focus w-full rounded-xl px-4 py-3.5 pr-12 text-sm text-white outline-none placeholder:text-zinc-500"
                aria-label="Password"
              />
              <PasswordVisibilityToggle
                visible={showPassword}
                onToggle={() => setShowPassword((current) => !current)}
              />
            </div>
          </label>

          {passwordResetSuccess && (
            <p className="neo-inset rounded-xl px-3 py-2 text-sm text-zinc-200" role="status">
              Password updated. You can log in with your new password.
            </p>
          )}

          {error && (
            <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 items-center gap-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="neo-cta neo-focus rounded-xl bg-violet-600 px-4 py-3 text-sm font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in…' : 'Log in'}
            </button>
            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-sm text-violet-400 hover:text-violet-300"
                tabIndex={0}
              >
                Forgot password?
              </Link>
            </div>
          </div>
        </form>

        <SocialAuthPlaceholders dividerLabel="Or continue with" />
      </AuthLayout>
    </LampRevealScene>
  )
}
