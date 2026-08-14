import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { authApi, ApiClientError } from '../api/auth'
import { AuthLayout } from '../components/auth/AuthLayout'

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setMessage(null)
    setDevResetUrl(null)
    setIsSubmitting(true)

    try {
      const response = await authApi.forgotPassword({ email })
      setMessage(response.data.message)
      setDevResetUrl(response.data.devResetUrl ?? null)
    } catch (err) {
      const nextMessage =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to send reset instructions. Please try again.'
      setError(nextMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Forgot password"
      subtitle={
        <>
          Remembered it?{' '}
          <Link to="/login" className="text-violet-400 hover:text-violet-300" tabIndex={0}>
            Back to log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-zinc-400">
          Enter the email for your account and we&apos;ll send a link to reset your password.
        </p>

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
            className="neo-inset neo-focus w-full rounded-xl px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-500"
            aria-label="Email"
          />
        </label>

        {error && (
          <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">
            {error}
          </p>
        )}

        {message && (
          <div className="neo-inset space-y-2 rounded-xl px-3 py-2 text-sm text-zinc-200" role="status">
            <p>{message}</p>
            {devResetUrl && (
              <p>
                Dev reset link:{' '}
                <a href={devResetUrl} className="text-violet-400 hover:text-violet-300">
                  Open reset page
                </a>
              </p>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="neo-cta neo-focus w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-medium text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Sending…' : 'Send reset link'}
        </button>
      </form>
    </AuthLayout>
  )
}
