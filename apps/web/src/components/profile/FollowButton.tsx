import { cn } from '../../lib/utils'
import { useFollowUser, useUnfollowUser } from '../../hooks/useFollow'

const ChevronDownIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    fill="currentColor"
    className="h-3.5 w-3.5"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
      clipRule="evenodd"
    />
  </svg>
)

type FollowButtonProps = {
  username: string
  isFollowing: boolean
  className?: string
}

export const FollowButton = ({ username, isFollowing, className }: FollowButtonProps) => {
  const followMutation = useFollowUser(username)
  const unfollowMutation = useUnfollowUser(username)
  const isPending = followMutation.isPending || unfollowMutation.isPending

  const handleClick = () => {
    if (isFollowing) {
      unfollowMutation.mutate()
      return
    }
    followMutation.mutate()
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handleClick()
    }
  }

  return (
    <button
      type="button"
      aria-label={isFollowing ? `Unfollow ${username}` : `Follow ${username}`}
      aria-pressed={isFollowing}
      tabIndex={0}
      disabled={isPending}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cn(
        'neo-sm neo-press neo-focus inline-flex shrink-0 items-center justify-center gap-1 rounded-xl px-3 py-2.5 text-sm font-medium text-accent disabled:opacity-50',
        className,
      )}
    >
      {isFollowing ? (
        <>
          Following
          <ChevronDownIcon />
        </>
      ) : (
        'Follow'
      )}
    </button>
  )
}
