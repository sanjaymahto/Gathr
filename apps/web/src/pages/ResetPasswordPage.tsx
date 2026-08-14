import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi, ApiClientError } from '../api/auth'
import { AuthLayout } from '../components/auth/AuthLayout'
import { PasswordVisibilityToggle } from '../components/auth/PasswordVisibilityToggle'

export const ResetPasswordPage = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = useMemo(() => searchParams.get('token')?.trim() ?? '', [searchParams])

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!token) {
      setError('This reset link is invalid or incomplete.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setIsSubmitting(true)

    try {
      await authApi.resetPassword({ token, newPassword: password })
      navigate('/login', { replace: true, state: { passwordReset: true } })
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to reset password. Please try again.'
      setError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Reset password"
      subtitle={
        <>
          Or{' '}
          <Link to="/login" className="text-violet-400 hover:text-violet-300" tabIndex={0}>
            return to log in
          </Link>
        </>
      }
    >
      {!token ? (
        <div className="space-y-4">
          <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">
            This reset link is invalid or incomplete. Request a new one from the forgot password
            page.
          </p>
          <Link
            to="/forgot-password"
            className="neo-cta neo-focus inline-flex w-full items-center justify-center rounded-xl bg-violet-600 px-4 py-3 text-sm font-medium text-white hover:bg-violet-500"
          >
            Forgot password
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="sr-only">New password</span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                name="newPassword"
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="New password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="neo-inset neo-focus w-full rounded-xl px-4 py-3 pr-12 text-sm text-white outline-none placeholder:text-zinc-500"
                aria-label="New password"
              />
              <PasswordVisibilityToggle
                visible={showPassword}
                onToggle={() => setShowPassword((current) => !current)}
              />
            </div>
          </label>

          <label className="block">
            <span className="sr-only">Confirm new password</span>
            <input
              type={showPassword ? 'text' : 'password'}
              name="confirmPassword"
              autoComplete="new-password"
              required
              minLength={8}
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="neo-inset neo-focus w-full rounded-xl px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-500"
              aria-label="Confirm new password"
            />
          </label>

          {error && (
            <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="neo-cta neo-focus w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Updating…' : 'Update password'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
