import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiClientError } from '../api/client'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { MarkdownBody } from '../components/myspace/MarkdownBody'
import { getCategoryLabel, useCategories } from '../hooks/useCategories'
import {
  useDeleteMySpaceArticle,
  useMySpaceArticle,
  usePublishMySpaceArticle,
  useUnpublishMySpaceArticle,
} from '../hooks/useMySpace'
import { formatDate } from '../lib/utils'
import { useAuthStore } from '../stores/authStore'

export const MySpaceArticlePage = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const { data: categories = [] } = useCategories()
  const deleteMutation = useDeleteMySpaceArticle()
  // Disable the detail query once delete succeeds so cache cleanup can't remount/refetch it.
  const { data: article, isLoading, isError, error } = useMySpaceArticle(
    deleteMutation.isSuccess ? undefined : id,
  )
  const publishMutation = usePublishMySpaceArticle()
  const unpublishMutation = useUnpublishMySpaceArticle()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const isPublishing = publishMutation.isPending || unpublishMutation.isPending

  const handleDelete = async () => {
    if (!id) return
    try {
      await deleteMutation.mutateAsync(id)
      setConfirmOpen(false)
      navigate('/my-space', { replace: true })
    } catch {
      setConfirmOpen(false)
    }
  }

  const handlePublish = async () => {
    if (!id) return
    setActionError(null)

    if (!user?.username) {
      setActionError('Claim a username on your profile before publishing.')
      return
    }

    try {
      await publishMutation.mutateAsync(id)
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'Could not publish article.',
      )
    }
  }

  const handleUnpublish = async () => {
    if (!id) return
    setActionError(null)

    try {
      await unpublishMutation.mutateAsync(id)
    } catch (err) {
      setActionError(
        err instanceof ApiClientError ? err.message : 'Could not unpublish article.',
      )
    }
  }

  if (deleteMutation.isSuccess) {
    return null
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-accent-muted">
        Loading article…
      </div>
    )
  }

  if (isError || !article) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="text-sm text-danger-text">
          {error instanceof ApiClientError ? error.message : 'Article not found.'}
        </p>
        <Link to="/my-space" className="mt-4 inline-block text-sm font-medium text-accent">
          ← Back to My Space
        </Link>
      </div>
    )
  }

  const categoryLabel = getCategoryLabel(categories, article.category)
  const isPublished = article.status === 'published'

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="sticky top-0 z-10 border-b border-border bg-surface/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          <Link
            to="/my-space"
            className="text-sm font-medium text-accent transition-colors hover:text-accent-muted"
          >
            ← My Space
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            {isPublished ? (
              <>
                {user?.username && (
                  <Link
                    to={`/u/${user.username}/articles/${article.id}`}
                    className="neo-sm neo-press neo-focus rounded-xl px-3 py-2 text-sm font-medium text-accent"
                  >
                    View on profile
                  </Link>
                )}
                <button
                  type="button"
                  aria-label="Unpublish article"
                  tabIndex={0}
                  onClick={() => void handleUnpublish()}
                  disabled={isPublishing}
                  className="neo-sm neo-press neo-focus rounded-xl px-3 py-2 text-sm font-medium text-accent disabled:opacity-50"
                >
                  {unpublishMutation.isPending ? 'Unpublishing…' : 'Unpublish'}
                </button>
              </>
            ) : (
              <button
                type="button"
                aria-label="Publish article"
                tabIndex={0}
                onClick={() => void handlePublish()}
                disabled={isPublishing}
                className="neo-sm neo-press neo-focus rounded-xl bg-accent px-3 py-2 text-sm font-medium text-on-accent disabled:opacity-50"
              >
                {publishMutation.isPending ? 'Publishing…' : 'Publish'}
              </button>
            )}
            <Link
              to={`/my-space/${article.id}/edit`}
              className="neo-sm neo-press neo-focus rounded-xl px-3 py-2 text-sm font-medium text-accent"
            >
              Edit
            </Link>
            <button
              type="button"
              aria-label="Delete article"
              tabIndex={0}
              onClick={() => setConfirmOpen(true)}
              className="neo-sm neo-press neo-focus rounded-xl px-3 py-2 text-sm font-medium text-danger-text"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
        <article className="mx-auto max-w-3xl">
          {actionError && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-danger-text/30 bg-danger-bg px-4 py-3 text-sm text-danger-text"
            >
              <p>{actionError}</p>
              {!user?.username && (
                <Link to="/profile" className="mt-2 inline-block font-medium underline">
                  Set username on Profile
                </Link>
              )}
            </div>
          )}

          {article.coverImage && (
            <img
              src={article.coverImage}
              alt=""
              className="mb-6 aspect-video w-full rounded-2xl object-cover"
            />
          )}
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent-muted">
              My Space · {categoryLabel}
            </p>
            <span
              className={
                isPublished
                  ? 'rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent'
                  : 'rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-accent-muted'
              }
            >
              {isPublished ? 'Published' : 'Draft'}
            </span>
          </div>
          <h1 className="text-2xl font-semibold leading-tight text-accent sm:text-3xl">
            {article.title}
          </h1>
          <p className="mt-2 text-sm text-accent-muted">
            Updated {formatDate(article.updatedAt)}
            {isPublished && article.publishedAt
              ? ` · Published ${formatDate(article.publishedAt)}`
              : null}
          </p>
          <MarkdownBody content={article.content} className="mt-8" />
        </article>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        title="Delete article?"
        description="This permanently removes the article from My Space. This cannot be undone."
        confirmLabel="Delete"
        isPending={deleteMutation.isPending}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
