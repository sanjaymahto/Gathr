import { useCallback, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiClientError } from '../api/client'
import { ClapButton } from '../components/engagement/ClapButton'
import { CommentCount } from '../components/engagement/CommentCount'
import { CommentsSection } from '../components/engagement/CommentsSection'
import { MarkdownBody } from '../components/myspace/MarkdownBody'
import { AuthorDetailsCard } from '../components/profile/AuthorDetailsCard'
import { getCategoryLabel, useCategories } from '../hooks/useCategories'
import { useFavoriteArticle, useMarkArticleOpened, useSaveArticle } from '../hooks/useArticles'
import { useClapArticle, useUnclapArticle } from '../hooks/useEngagement'
import { usePublicArticle } from '../hooks/usePublicProfile'
import { cn, formatDate } from '../lib/utils'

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

export const PublicArticlePage = () => {
  const { username, id } = useParams<{ username: string; id: string }>()
  const { data: categories = [] } = useCategories()
  const { data: article, isLoading, isError, error } = usePublicArticle(username, id)
  const saveMutation = useSaveArticle()
  const favoriteMutation = useFavoriteArticle()
  const markOpenedMutation = useMarkArticleOpened()
  const clapMutation = useClapArticle(id ?? '', username)
  const unclapMutation = useUnclapArticle(id ?? '', username)

  useEffect(() => {
    if (!article?.id) return
    markOpenedMutation.mutate(article.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mark once per opened article
  }, [article?.id])

  const handleClap = useCallback(() => {
    if (!id) return
    clapMutation.mutate(undefined)
  }, [clapMutation, id])

  const handleUnclap = useCallback(() => {
    if (!id) return
    unclapMutation.mutate()
  }, [id, unclapMutation])

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-accent-muted">
        Loading article…
      </div>
    )
  }

  if (isError || !article || !username) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="text-sm text-danger-text">
          {error instanceof ApiClientError ? error.message : 'Article not found.'}
        </p>
        {username ? (
          <Link
            to={`/u/${username}`}
            className="mt-4 inline-block text-sm font-medium text-accent"
          >
            ← Back to profile
          </Link>
        ) : (
          <Link to="/" className="mt-4 inline-block text-sm font-medium text-accent">
            ← Back home
          </Link>
        )}
      </div>
    )
  }

  const categoryLabel = getCategoryLabel(categories, article.category)

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="sticky top-0 z-10 border-b border-border bg-surface/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <Link
            to={`/u/${username}`}
            className="text-sm font-medium text-accent transition-colors hover:text-accent-muted"
          >
            ← @{username}
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={article.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
              aria-pressed={article.isFavorite}
              tabIndex={0}
              onClick={() =>
                favoriteMutation.mutate({
                  articleId: article.id,
                  favorite: article.isFavorite,
                })
              }
              disabled={favoriteMutation.isPending}
              className={cn(
                'neo-icon neo-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:opacity-50',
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
              onClick={() =>
                saveMutation.mutate({
                  articleId: article.id,
                  saved: article.isSaved,
                })
              }
              disabled={saveMutation.isPending}
              className={cn(
                'neo-icon neo-focus flex h-9 w-9 shrink-0 items-center justify-center rounded-full disabled:opacity-50',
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

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
        <article className="mx-auto max-w-3xl">
          {article.coverImage && (
            <img
              src={article.coverImage}
              alt=""
              className="mb-6 aspect-video w-full rounded-2xl object-cover"
            />
          )}
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-accent-muted">
            {categoryLabel}
          </p>
          <h1 className="text-2xl font-semibold leading-tight text-accent sm:text-3xl">
            {article.title}
          </h1>
          <p className="mt-2 text-sm text-accent-muted">
            {article.author ? `By ${article.author} · ` : null}
            Published {formatDate(article.publishedAt)}
          </p>
          <MarkdownBody content={article.content} className="mt-8" />

          <div className="mt-10 border-t border-border pt-8">
            <AuthorDetailsCard profile={article.authorProfile} />
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-border py-5">
            <ClapButton
              clapCount={article.clapCount}
              viewerClapCount={article.viewerClapCount}
              isPending={clapMutation.isPending || unclapMutation.isPending}
              onClap={handleClap}
              onUnclap={handleUnclap}
            />
            <CommentCount count={article.commentCount} showLabel className="text-sm" />
          </div>

          <CommentsSection
            articleId={article.id}
            username={username}
            commentCount={article.commentCount}
          />
        </article>
      </div>
    </div>
  )
}
