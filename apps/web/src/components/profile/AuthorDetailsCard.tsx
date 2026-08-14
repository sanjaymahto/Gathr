import { Link } from 'react-router-dom'
import type { PublicProfile } from '@gathr/shared'
import { Avatar } from './Avatar'
import { FollowButton } from './FollowButton'
import { formatCompactCount } from '../../lib/utils'
import { useAuthStore } from '../../stores/authStore'

type AuthorDetailsCardProps = {
  profile: PublicProfile
  showWrittenBy?: boolean
}

export const AuthorDetailsCard = ({
  profile,
  showWrittenBy = true,
}: AuthorDetailsCardProps) => {
  const currentUser = useAuthStore((state) => state.user)
  const displayName = profile.name || profile.username
  const isOwnProfile = currentUser?.username === profile.username

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-4 sm:items-center">
        <Link
          to={`/u/${profile.username}`}
          aria-label={`View ${displayName}'s profile`}
          className="shrink-0"
        >
          <Avatar name={displayName} avatarUrl={profile.avatarUrl} size="lg" />
        </Link>

        <div className="min-w-0 space-y-1">
          <Link
            to={`/u/${profile.username}`}
            className="block text-base font-semibold text-accent hover:underline"
          >
            {showWrittenBy ? `Written by ${displayName}` : displayName}
          </Link>
          <p className="text-sm text-accent-muted">
            {formatCompactCount(profile.followerCount)}{' '}
            {profile.followerCount === 1 ? 'follower' : 'followers'}
            {' · '}
            {formatCompactCount(profile.followingCount)} following
          </p>
          {profile.bio ? (
            <p className="text-sm leading-relaxed text-accent-muted">{profile.bio}</p>
          ) : null}
        </div>
      </div>

      {!isOwnProfile ? (
        <FollowButton username={profile.username} isFollowing={profile.isFollowing} />
      ) : null}
    </div>
  )
}
