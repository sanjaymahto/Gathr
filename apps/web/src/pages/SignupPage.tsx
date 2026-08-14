import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiClientError } from '../api/client'
import { useAuthStore } from '../stores/authStore'
import { AuthLayout } from '../components/auth/AuthLayout'
import { PasswordVisibilityToggle } from '../components/auth/PasswordVisibilityToggle'
import { SocialAuthPlaceholders } from '../components/auth/SocialAuthPlaceholders'

export const SignupPage = () => {
  const navigate = useNavigate()
  const register = useAuthStore((state) => state.register)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!agreed) {
      setError('Please agree to the Terms & Conditions')
      return
    }

    setIsSubmitting(true)

    try {
      await register({
        email,
        password,
        firstName,
        lastName: lastName || undefined,
      })
      navigate('/onboarding/interests', { replace: true })
    } catch (err) {
      const message =
        err instanceof ApiClientError ? err.message : 'Unable to create account. Please try again.'
      setError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create an account"
      subtitle={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-violet-400 hover:text-violet-300" tabIndex={0}>
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="sr-only">First name</span>
            <input
              type="text"
              name="firstName"
              autoComplete="given-name"
              required
              placeholder="First name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              className="neo-inset neo-focus w-full rounded-xl px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-500"
              aria-label="First name"
            />
          </label>
          <label className="block">
            <span className="sr-only">Last name</span>
            <input
              type="text"
              name="lastName"
              autoComplete="family-name"
              placeholder="Last name"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              className="neo-inset neo-focus w-full rounded-xl px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-500"
              aria-label="Last name"
            />
          </label>
        </div>

        <label className="block">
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

        <label className="block">
          <span className="sr-only">Password</span>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="new-password"
              required
              minLength={8}
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="neo-inset neo-focus w-full rounded-xl px-4 py-3 pr-12 text-sm text-white outline-none placeholder:text-zinc-500"
              aria-label="Password"
            />
            <PasswordVisibilityToggle
              visible={showPassword}
              onToggle={() => setShowPassword((current) => !current)}
            />
          </div>
        </label>

        <label className="flex items-start gap-3 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
            className="mt-1 h-4 w-4 rounded border-white/20 bg-white/5 text-violet-600 focus:ring-violet-500"
            aria-label="Agree to Terms and Conditions"
          />
          <span>
            I agree to the{' '}
            <span className="text-violet-400 underline underline-offset-2">Terms & Conditions</span>
          </span>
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
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <SocialAuthPlaceholders dividerLabel="Or register with" />
    </AuthLayout>
  )
}
