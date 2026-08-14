import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { ArticleWithRelations, PublicArticleListItem } from '@gathr/shared'
import { ApiClientError } from '../api/client'
import { ArticleCoverPlaceholder } from '../components/articles/ArticleCoverPlaceholder'
import { CommentCount } from '../components/engagement/CommentCount'
import { FollowButton } from '../components/profile/FollowButton'
import { Avatar } from '../components/profile/Avatar'
import { useFavoriteArticle, useSaveArticle } from '../hooks/useArticles'
import { getCategoryLabel, useCategories } from '../hooks/useCategories'
import { usePublicProfile } from '../hooks/usePublicProfile'
import { getArticleCoverImage } from '../lib/articleMedia'
import { cn, formatCompactCount, formatDate } from '../lib/utils'
import { useAuthStore } from '../stores/authStore'

const BookmarkIcon = ({ filled }: { filled: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth={2}
    className="h-4 w-4"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0111.186 0z"
    />
  </svg>
)

const FavoriteIcon = ({ filled }: { filled: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth={2}
    className="h-4 w-4"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
    />
  </svg>
)

const toCardArticle = (article: PublicArticleListItem): ArticleWithRelations => ({
  id: article.id,
  title: article.title,
  url: `https://myspace.gathr.local/${article.id}`,
  canonicalUrl: null,
  storyGroupId: null,
  excerpt: article.excerpt,
  coverImage: article.coverImage,
  createdAt: article.publishedAt,
  publishedAt: article.publishedAt,
  updatedAt: article.publishedAt,
  author: article.author,
  profileUsername: null,
  profileAvatarUrl: null,
  category: article.category,
  tags: ['my-space'],
  importanceScore: 0,
  isSaved: article.isSaved,
  isFavorite: article.isFavorite,
  isRead: false,
  isOpened: true,
  readProgress: 0,
  savedAt: null,
  favoriteAt: null,
  note: null,
  commentCount: article.commentCount,
  source: {
    id: 'my-space',
    name: 'My Space',
    type: 'WEBSITE',
  },
  summary: null,
})

const PublicArticleCard = ({
  username,
  article,
}: {
  username: string
  article: PublicArticleListItem
}) => {
  const { data: categories = [] } = useCategories()
  const saveMutation = useSaveArticle()
  const favoriteMutation = useFavoriteArticle()
  const [coverFailed, setCoverFailed] = useState(false)
  const cardArticle = toCardArticle(article)
  const coverImage = article.coverImage ?? getArticleCoverImage(cardArticle)
  const showPlaceholder = !coverImage || coverFailed
  const categoryLabel = getCategoryLabel(categories, article.category)
  const articleHref = `/u/${username}/articles/${article.id}`

  const handleSave = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    saveMutation.mutate({ articleId: article.id, saved: article.isSaved })
  }

  const handleFavorite = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    favoriteMutation.mutate({ articleId: article.id, favorite: article.isFavorite })
  }

  const handleSaveKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      event.stopPropagation()
      saveMutation.mutate({ articleId: article.id, saved: article.isSaved })
    }
  }

  const handleFavoriteKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      event.stopPropagation()
      favoriteMutation.mutate({ articleId: article.id, favorite: article.isFavorite })
    }
  }

  return (
    <article className="neo-card group flex flex-col overflow-hidden rounded-2xl">
      <Link to={articleHref} className="relative aspect-video overflow-hidden bg-surface-muted">
        {showPlaceholder ? (
          <ArticleCoverPlaceholder article={cardArticle} showSavedOnly={false} />
        ) : (
          <img
            src={coverImage}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            onError={() => setCoverFailed(true)}
          />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
          {categoryLabel}
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        <Link
          to={articleHref}
          className="line-clamp-2 text-base font-semibold leading-snug text-accent transition-colors hover:underline"
        >
          {article.title}
        </Link>
        {article.excerpt && (
          <p className="line-clamp-2 text-sm leading-relaxed text-accent-muted">{article.excerpt}</p>
        )}
        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <div className="min-w-0 text-xs text-accent-muted">
            {article.author ? (
              <p className="truncate font-medium text-accent">{article.author}</p>
            ) : null}
            <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
            {(article.clapCount > 0 || article.commentCount > 0) && (
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                {article.clapCount > 0 && (
                  <span
                    className="inline-flex items-center gap-1 tabular-nums"
                    aria-label={`${article.clapCount} ${article.clapCount === 1 ? 'clap' : 'claps'}`}
                    title={`${article.clapCount} ${article.clapCount === 1 ? 'clap' : 'claps'}`}
                  >
                    {article.clapCount} {article.clapCount === 1 ? 'clap' : 'claps'}
                  </span>
                )}
                <CommentCount count={article.commentCount} className="text-xs" />
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label={article.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
              aria-pressed={article.isFavorite}
              tabIndex={0}
              onClick={handleFavorite}
              onKeyDown={handleFavoriteKeyDown}
              disabled={favoriteMutation.isPending}
              className={cn(
                'neo-icon neo-focus flex h-7 w-7 items-center justify-center rounded-full transition-colors disabled:opacity-50',
                article.isFavorite
                  ? 'bg-amber-500 text-white hover:bg-amber-600'
                  : 'text-accent-muted hover:text-accent',
              )}
            >
              <FavoriteIcon filled={article.isFavorite} />
            </button>

            <button
              type="button"
              aria-label={article.isSaved ? 'Remove bookmark' : 'Save to bookmarks'}
              aria-pressed={article.isSaved}
              tabIndex={0}
              onClick={handleSave}
              onKeyDown={handleSaveKeyDown}
              disabled={saveMutation.isPending}
              className={cn(
                'neo-icon neo-focus flex h-7 w-7 items-center justify-center rounded-full transition-colors disabled:opacity-50',
                article.isSaved
                  ? 'bg-accent text-on-accent hover:opacity-90'
                  : 'text-accent-muted hover:text-accent',
              )}
            >
              <BookmarkIcon filled={article.isSaved} />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

export const PublicProfilePage = () => {
  const { username } = useParams<{ username: string }>()
  const currentUser = useAuthStore((state) => state.user)
  const { data, isLoading, isError, error } = usePublicProfile(username)

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-accent-muted">
        Loading profile…
      </div>
    )
  }

  if (isError || !data || !username) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="text-sm text-danger-text">
          {error instanceof ApiClientError ? error.message : 'Profile not found.'}
        </p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-accent">
          ← Back home
        </Link>
      </div>
    )
  }

  const { profile, articles } = data
  const isOwnProfile = currentUser?.username === profile.username
  const displayName = profile.name || profile.username

  return (
    <div className="flex h-full flex-col overflow-hidden px-4 sm:px-6">
      <header className="flex shrink-0 flex-col gap-3 border-b border-border py-6 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-start gap-4">
          <Avatar name={displayName} avatarUrl={profile.avatarUrl} size="lg" />
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent-muted">
              Public profile
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-accent sm:text-3xl">
              {displayName}
            </h1>
            <p className="mt-1 text-sm text-accent-muted">@{profile.username}</p>
            <p className="mt-3 text-sm text-accent-muted">
              {formatCompactCount(profile.followerCount)}{' '}
              {profile.followerCount === 1 ? 'follower' : 'followers'}
              {' · '}
              {formatCompactCount(profile.followingCount)} following
              {' · '}
              {profile.publishedArticleCount}{' '}
              {profile.publishedArticleCount === 1 ? 'published article' : 'published articles'}
              {isOwnProfile ? (
                <>
                  {' · '}
                  <Link to="/my-space" className="font-medium text-accent underline">
                    Manage in My Space
                  </Link>
                </>
              ) : null}
            </p>
            {profile.bio ? (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-accent-muted">
                {profile.bio}
              </p>
            ) : null}
          </div>
        </div>
        {!isOwnProfile ? (
          <div className="flex shrink-0 items-center self-start">
            <FollowButton username={profile.username} isFollowing={profile.isFollowing} />
          </div>
        ) : null}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto py-6">
        {articles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
            <p className="text-base font-medium text-accent">No published articles yet</p>
            <p className="mt-2 text-sm text-accent-muted">
              {isOwnProfile
                ? 'Publish a draft from My Space to show it here.'
                : 'This writer has not published anything yet.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 p-1 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
            {articles.map((article) => (
              <PublicArticleCard key={article.id} username={profile.username} article={article} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
