import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MAX_BIO_LENGTH } from '@gathr/shared'
import { InterestPicker } from '../components/auth/InterestPicker'
import { Avatar } from '../components/profile/Avatar'
import { uploadAvatarImage } from '../components/profile/avatarUpload'
import { authApi } from '../api/auth'
import { ApiClientError } from '../api/client'
import { useAuthStore } from '../stores/authStore'

export const ProfilePage = () => {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const logout = useAuthStore((state) => state.logout)
  const refreshMe = useAuthStore((state) => state.refreshMe)

  const [name, setName] = useState(user?.name ?? '')
  const [username, setUsername] = useState(user?.username ?? '')
  const [bio, setBio] = useState(user?.bio ?? '')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl ?? null)
  const [selected, setSelected] = useState<string[]>([])
  const [mutedKeywords, setMutedKeywords] = useState<string[]>([])
  const [keywordInput, setKeywordInput] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [isSavingInterests, setIsSavingInterests] = useState(false)
  const [isSavingMutes, setIsSavingMutes] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [isLoadingPreferences, setIsLoadingPreferences] = useState(true)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)

  useEffect(() => {
    setName(user?.name ?? '')
    setUsername(user?.username ?? '')
    setBio(user?.bio ?? '')
    setAvatarUrl(user?.avatarUrl ?? null)
  }, [user?.name, user?.username, user?.bio, user?.avatarUrl])

  useEffect(() => {
    let cancelled = false

    const loadPreferences = async () => {
      setIsLoadingPreferences(true)
      try {
        const response = await authApi.getPreferences()
        if (!cancelled) {
          setSelected(response.data.interestedCategories)
          setMutedKeywords(response.data.mutedKeywords ?? [])
        }
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof ApiClientError
              ? err.message
              : 'Unable to load preferences'
          setError(msg)
        }
      } finally {
        if (!cancelled) setIsLoadingPreferences(false)
      }
    }

    void loadPreferences()
    return () => {
      cancelled = true
    }
  }, [])

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setError(null)
    setMessage(null)
    setIsUploadingAvatar(true)

    try {
      const dataUrl = await uploadAvatarImage(file)
      setAvatarUrl(dataUrl)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to upload photo'
      setError(msg)
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const handleRemoveAvatar = () => {
    setAvatarUrl(null)
    setError(null)
    setMessage(null)
  }

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setMessage(null)
    setIsSavingProfile(true)

    try {
      const trimmedUsername = username.trim().toLowerCase()
      const response = await authApi.updateProfile({
        name,
        bio,
        avatarUrl,
        ...(trimmedUsername ? { username: trimmedUsername } : {}),
      })
      setUser(response.data)
      setMessage('Profile updated')
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : 'Unable to update profile'
      setError(msg)
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleSaveInterests = async () => {
    setError(null)
    setMessage(null)

    if (selected.length < 3) {
      setError('Select at least 3 interests')
      return
    }

    setIsSavingInterests(true)

    try {
      await authApi.updatePreferences({
        interestedCategories: selected,
        completeOnboarding: !user?.onboardingCompletedAt,
      })
      await refreshMe()
      setMessage('Interests saved')
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : 'Unable to save interests'
      setError(msg)
    } finally {
      setIsSavingInterests(false)
    }
  }

  const handleAddMutedKeyword = () => {
    const value = keywordInput.trim().toLowerCase()
    if (value.length < 2) return
    if (mutedKeywords.includes(value)) {
      setKeywordInput('')
      return
    }
    setMutedKeywords((prev) => [...prev, value])
    setKeywordInput('')
  }

  const handleRemoveMutedKeyword = (keyword: string) => {
    setMutedKeywords((prev) => prev.filter((item) => item !== keyword))
  }

  const handleSaveMutes = async () => {
    setError(null)
    setMessage(null)
    setIsSavingMutes(true)

    try {
      await authApi.updatePreferences({ mutedKeywords })
      setMessage('Muted keywords saved')
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : 'Unable to save muted keywords'
      setError(msg)
    } finally {
      setIsSavingMutes(false)
    }
  }

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setMessage(null)

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match')
      return
    }

    setIsChangingPassword(true)

    try {
      await authApi.changePassword({ currentPassword, newPassword })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setMessage('Password updated')
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : 'Unable to change password'
      setError(msg)
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl space-y-8 p-4 sm:p-6 lg:p-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-accent">Profile</h1>
          <p className="mt-1 text-sm text-accent-muted">
            Manage your account and reading interests.
          </p>
        </div>
        <button
          type="button"
          aria-label="Log out"
          tabIndex={0}
          onClick={handleLogout}
          className="neo-sm neo-press neo-focus shrink-0 rounded-xl px-4 py-2.5 text-sm font-medium text-accent"
        >
          Log out
        </button>
      </div>

      <form onSubmit={handleSaveProfile} className="neo space-y-4 rounded-2xl p-5">
        <h2 className="text-sm font-medium text-accent">Account</h2>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar name={name || user?.email || 'You'} avatarUrl={avatarUrl} size="lg" />
          <div className="space-y-2">
            <p className="text-xs font-medium text-accent-muted">Profile photo</p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Upload profile photo"
                onChange={handleAvatarChange}
              />
              <button
                type="button"
                aria-label="Upload profile photo"
                tabIndex={0}
                disabled={isUploadingAvatar || isSavingProfile}
                onClick={() => fileInputRef.current?.click()}
                className="neo-sm neo-press neo-focus rounded-xl px-3 py-2 text-sm font-medium text-accent disabled:opacity-50"
              >
                {isUploadingAvatar ? 'Uploading…' : avatarUrl ? 'Change photo' : 'Upload photo'}
              </button>
              {avatarUrl ? (
                <button
                  type="button"
                  aria-label="Remove profile photo"
                  tabIndex={0}
                  disabled={isUploadingAvatar || isSavingProfile}
                  onClick={handleRemoveAvatar}
                  className="neo-sm neo-press neo-focus rounded-xl px-3 py-2 text-sm font-medium text-accent-muted disabled:opacity-50"
                >
                  Remove
                </button>
              ) : null}
            </div>
            <p className="text-xs text-accent-muted">JPG, PNG, or GIF up to 1MB.</p>
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-accent-muted">Display name</span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            aria-label="Display name"
            className="neo-inset neo-focus w-full rounded-xl px-3 py-2.5 text-sm outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-accent-muted">Username</span>
          <input
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value.toLowerCase())}
            aria-label="Username"
            placeholder="your_username"
            autoComplete="username"
            pattern="[a-z0-9_]{3,32}"
            title="3–32 characters: lowercase letters, numbers, underscores"
            className="neo-inset neo-focus w-full rounded-xl px-3 py-2.5 text-sm outline-none"
          />
          <span className="block text-xs text-accent-muted">
            Required to publish My Space articles. Lowercase letters, numbers, and underscores
            only.
          </span>
          {user?.username && (
            <Link
              to={`/u/${user.username}`}
              className="mt-1 inline-block text-xs font-medium text-accent underline"
            >
              View public profile → /u/{user.username}
            </Link>
          )}
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-accent-muted">Bio</span>
          <textarea
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            aria-label="Bio"
            placeholder="A short line about you"
            maxLength={MAX_BIO_LENGTH}
            rows={3}
            className="neo-inset neo-focus w-full resize-y rounded-xl px-3 py-2.5 text-sm outline-none"
          />
          <span className="block text-xs text-accent-muted">
            {bio.length}/{MAX_BIO_LENGTH}
          </span>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-accent-muted">Email</span>
          <input
            type="email"
            value={user?.email ?? ''}
            readOnly
            aria-label="Email"
            className="neo-inset neo-focus w-full cursor-not-allowed rounded-xl px-3 py-2.5 text-sm text-accent-muted opacity-80"
          />
        </label>

        <button
          type="submit"
          disabled={isSavingProfile}
          className="neo-sm neo-press neo-focus rounded-xl px-4 py-2.5 text-sm font-medium text-accent disabled:opacity-50"
        >
          {isSavingProfile ? 'Saving…' : 'Save profile'}
        </button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="neo space-y-4 rounded-2xl p-5"
      >
        <div>
          <h2 className="text-sm font-medium text-accent">Security</h2>
          <p className="mt-1 text-xs text-accent-muted">Change your account password.</p>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-accent-muted">Current password</span>
          <input
            type={showPasswords ? 'text' : 'password'}
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            required
            autoComplete="current-password"
            aria-label="Current password"
            className="neo-inset neo-focus w-full rounded-xl px-3 py-2.5 text-sm outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-accent-muted">New password</span>
          <input
            type={showPasswords ? 'text' : 'password'}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            aria-label="New password"
            className="neo-inset neo-focus w-full rounded-xl px-3 py-2.5 text-sm outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-accent-muted">Confirm new password</span>
          <input
            type={showPasswords ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            minLength={8}
            autoComplete="new-password"
            aria-label="Confirm new password"
            className="neo-inset neo-focus w-full rounded-xl px-3 py-2.5 text-sm outline-none"
          />
        </label>

        <label className="flex items-center gap-2 text-sm text-accent-muted">
          <input
            type="checkbox"
            checked={showPasswords}
            onChange={(event) => setShowPasswords(event.target.checked)}
            className="h-4 w-4 rounded border-border"
            aria-label="Show passwords"
          />
          Show passwords
        </label>

        <button
          type="submit"
          disabled={isChangingPassword}
          className="neo-sm neo-press neo-focus rounded-xl px-4 py-2.5 text-sm font-medium text-accent disabled:opacity-50"
        >
          {isChangingPassword ? 'Updating…' : 'Update password'}
        </button>
      </form>

      <section className="neo space-y-4 rounded-2xl p-5">
        <div>
          <h2 className="text-sm font-medium text-accent">Interests</h2>
          <p className="mt-1 text-xs text-accent-muted">
            Pick from a wide topic list or add your own. Used to personalize ranking in your feed.
          </p>
        </div>

        {isLoadingPreferences ? (
          <p className="text-sm text-accent-muted">Loading interests…</p>
        ) : (
          <InterestPicker selected={selected} onChange={setSelected} />
        )}

        <button
          type="button"
          aria-label="Save interests"
          tabIndex={0}
          disabled={isSavingInterests || isLoadingPreferences}
          onClick={handleSaveInterests}
          className="neo-sm neo-press neo-focus rounded-xl px-4 py-2.5 text-sm font-medium text-accent disabled:opacity-50"
        >
          {isSavingInterests ? 'Saving…' : 'Save interests'}
        </button>
      </section>

      <section className="neo space-y-4 rounded-2xl p-5">
        <div>
          <h2 className="text-sm font-medium text-accent">Muted keywords</h2>
          <p className="mt-1 text-xs text-accent-muted">
            Hide feed articles whose title or excerpt contains these words. Mute whole sources from
            the Sources page.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={keywordInput}
            onChange={(event) => setKeywordInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                handleAddMutedKeyword()
              }
            }}
            placeholder="e.g. crypto, layoff"
            aria-label="Add muted keyword"
            className="neo-inset neo-focus min-w-[12rem] flex-1 rounded-xl px-3 py-2.5 text-sm text-accent outline-none"
          />
          <button
            type="button"
            aria-label="Add muted keyword"
            tabIndex={0}
            onClick={handleAddMutedKeyword}
            className="neo-sm neo-press neo-focus rounded-xl px-3 py-2.5 text-sm font-medium text-accent"
          >
            Add
          </button>
        </div>

        {mutedKeywords.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {mutedKeywords.map((keyword) => (
              <li key={keyword}>
                <button
                  type="button"
                  aria-label={`Remove muted keyword ${keyword}`}
                  tabIndex={0}
                  onClick={() => handleRemoveMutedKeyword(keyword)}
                  className="neo-sm rounded-xl px-3 py-1.5 text-xs font-medium text-accent"
                >
                  {keyword} ×
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-accent-muted">No muted keywords yet.</p>
        )}

        <button
          type="button"
          aria-label="Save muted keywords"
          tabIndex={0}
          disabled={isSavingMutes || isLoadingPreferences}
          onClick={handleSaveMutes}
          className="neo-sm neo-press neo-focus rounded-xl px-4 py-2.5 text-sm font-medium text-accent disabled:opacity-50"
        >
          {isSavingMutes ? 'Saving…' : 'Save muted keywords'}
        </button>
      </section>

      {(error || message) && (
        <p
          className={`rounded-lg px-3 py-2 text-sm ${
            error ? 'bg-danger-bg text-danger-text' : 'bg-surface-muted text-accent'
          }`}
          role={error ? 'alert' : 'status'}
        >
          {error ?? message}
        </p>
      )}
      </div>
    </div>
  )
}
