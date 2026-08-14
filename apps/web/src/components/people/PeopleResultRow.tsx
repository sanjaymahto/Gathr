import { Link } from 'react-router-dom'
import {
  PEOPLE_SUGGESTION_REASON_LABELS,
  type PeopleResult,
} from '@gathr/shared'
import { Avatar } from '../profile/Avatar'
import { FollowButton } from '../profile/FollowButton'
import { cn } from '../../lib/utils'

type PeopleResultRowProps = {
  person: PeopleResult
  onNavigate?: () => void
  compact?: boolean
  className?: string
}

export const PeopleResultRow = ({
  person,
  onNavigate,
  compact = false,
  className,
}: PeopleResultRowProps) => {
  const displayName = person.name || person.username
  const reasonLabel = person.reason
    ? PEOPLE_SUGGESTION_REASON_LABELS[person.reason]
    : null

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-xl',
        compact ? 'border-0 bg-transparent px-0 py-1.5' : 'neo-sm px-4 py-3',
        className,
      )}
    >
      <Link
        to={`/u/${person.username}`}
        aria-label={`Open ${displayName}'s profile`}
        onClick={onNavigate}
        className="flex min-w-0 flex-1 items-center gap-2.5"
      >
        <Avatar
          name={displayName}
          avatarUrl={person.avatarUrl}
          size={compact ? 'sm' : 'md'}
          className="shrink-0"
        />
        <span className="min-w-0 flex-1 overflow-hidden">
          <span className="block truncate text-sm font-medium text-accent">{displayName}</span>
          <span className="block truncate text-xs text-accent-muted">@{person.username}</span>
          {!compact && person.bio && (
            <span className="mt-0.5 line-clamp-1 block text-xs text-accent-muted">{person.bio}</span>
          )}
          {reasonLabel && (
            <span className="mt-0.5 block truncate text-xs text-accent-muted">{reasonLabel}</span>
          )}
        </span>
      </Link>
      <FollowButton
        username={person.username}
        isFollowing={person.isFollowing}
        className={cn('shrink-0', compact && '!rounded-full px-3 py-1.5 text-xs')}
      />
    </div>
  )
}
