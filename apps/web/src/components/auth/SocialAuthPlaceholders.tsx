type SocialAuthPlaceholdersProps = {
  dividerLabel: string
}

export const SocialAuthPlaceholders = ({ dividerLabel }: SocialAuthPlaceholdersProps) => {
  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center gap-3 text-xs text-zinc-500">
        <div className="h-px flex-1 bg-white/10" />
        <span>{dividerLabel}</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled
          aria-label="Continue with Google (coming soon)"
          className="neo-sm flex cursor-not-allowed items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm text-zinc-400 opacity-70"
        >
          <GoogleIcon />
          Google
        </button>
        <button
          type="button"
          disabled
          aria-label="Continue with Apple (coming soon)"
          className="neo-sm flex cursor-not-allowed items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm text-zinc-400 opacity-70"
        >
          <AppleIcon />
          Apple
        </button>
      </div>
      <p className="text-center text-xs text-zinc-500">Social login coming soon</p>
    </div>
  )
}

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.6h5.1c-.2 1.2-1.5 3.6-5.1 3.6-3.1 0-5.6-2.5-5.6-5.6S8.9 6.2 12 6.2c1.8 0 3 .7 3.7 1.4l2.5-2.4C16.7 3.7 14.5 2.7 12 2.7 6.9 2.7 2.7 6.9 2.7 12S6.9 21.3 12 21.3c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
    />
  </svg>
)

const AppleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
    <path d="M16.365 12.63c0-2.012 1.64-2.98 1.713-3.025-0.933-1.366-2.386-1.553-2.9-1.574-1.235-.126-2.41.728-3.036.728-.626 0-1.593-.71-2.62-.691-1.348.02-2.59.783-3.283 1.99-1.4 2.43-.358 6.03 1.007 8.004.668.97 1.464 2.06 2.51 2.02 1.007-.04 1.388-.65 2.606-.65 1.218 0 1.566.65 2.635.63 1.09-.02 1.78-0.99 2.447-1.97.772-1.13 1.09-2.22 1.108-2.276-.024-.01-2.126-.816-2.147-3.236zM14.27 6.36c.555-.673.93-1.607.827-2.54-.8.033-1.768.533-2.342 1.206-.514.595-.965 1.546-.843 2.458.89.07 1.8-.452 2.358-1.124z" />
  </svg>
)
