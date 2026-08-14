import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { MAX_COMMENT_LENGTH, type ArticleCommentItem } from '@gathr/shared'
import { ApiClientError } from '../../api/client'
import {
  useArticleComments,
  useCreateComment,
  useDeleteComment,
  useLikeComment,
  useUnlikeComment,
  useUpdateComment,
} from '../../hooks/useEngagement'
import { cn, formatCompactCount, formatRelativeTime } from '../../lib/utils'
import { useAuthStore } from '../../stores/authStore'
import { Avatar } from '../profile/Avatar'

type CommentsSectionProps = {
  articleId: string
  username: string
  commentCount: number
}

const authorLabel = (comment: ArticleCommentItem) =>
  comment.author.name || (comment.author.username ? `@${comment.author.username}` : 'Reader')

const countDescendants = (comment: ArticleCommentItem): number =>
  comment.replies.reduce((sum, reply) => sum + 1 + countDescendants(reply), 0)

const ReplyIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    fill="currentColor"
    className="h-3.5 w-3.5"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M12.207 2.232a.75.75 0 00-1.06.025l-4.5 4.75a.75.75 0 000 1.036l4.5 4.75a.75.75 0 001.085-1.036L8.79 8.25h7.46a.75.75 0 000-1.5H8.79l3.442-3.733a.75.75 0 00-.025-1.035z"
      clipRule="evenodd"
    />
  </svg>
)

const HeartIcon = ({ filled }: { filled: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    className="h-3.5 w-3.5"
    aria-hidden="true"
  >
    <path
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={filled ? 0 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M12 21s-6.716-4.351-9.33-7.4C.8 11.4.8 8.2 2.9 6.3c2-1.8 5-.9 6.5 1.1L12 10l2.6-2.6c1.5-2 4.5-2.9 6.5-1.1 2.1 1.9 2.1 5.1-.77 7.3C18.716 16.649 12 21 12 21z"
    />
  </svg>
)

const Composer = ({
  value,
  onChange,
  onSubmit,
  onCancel,
  isPending,
  error,
  placeholder = 'What are your thoughts?',
  submitLabel = 'Respond',
  autoFocus = false,
  compact = false,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: (event: FormEvent) => void
  onCancel?: () => void
  isPending: boolean
  error: string | null
  placeholder?: string
  submitLabel?: string
  autoFocus?: boolean
  compact?: boolean
}) => {
  const [focused, setFocused] = useState(autoFocus)
  const currentUser = useAuthStore((state) => state.user)
  const expanded = focused || value.length > 0
  const displayName = currentUser?.name || currentUser?.username || 'You'

  const handleCancel = () => {
    setFocused(false)
    onCancel?.()
  }

  return (
    <form
      onSubmit={onSubmit}
      className={cn(
        'overflow-hidden rounded-2xl border border-border/70 bg-surface-card transition-shadow duration-200',
        expanded
          ? 'shadow-[0_2px_12px_rgba(0,0,0,0.06)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.35)]'
          : 'shadow-sm',
      )}
    >
      <div className={cn('flex gap-2.5', compact ? 'p-2.5' : 'p-3 sm:p-3.5')}>
        <Avatar
          name={displayName}
          avatarUrl={currentUser?.avatarUrl}
          size={compact ? 'sm' : 'md'}
          className="mt-0.5"
        />
        <div className="min-w-0 flex-1">
          {expanded && currentUser && (
            <p className="mb-1 text-sm font-medium text-accent">{displayName}</p>
          )}
          <textarea
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onFocus={() => setFocused(true)}
            rows={expanded ? (compact ? 2 : 3) : 1}
            maxLength={MAX_COMMENT_LENGTH}
            placeholder={placeholder}
            aria-label={placeholder}
            autoFocus={autoFocus}
            className={cn(
              'w-full resize-none bg-transparent text-[15px] leading-relaxed text-accent outline-none placeholder:text-accent-muted/80',
              !expanded && 'h-7 overflow-hidden',
            )}
          />
        </div>
      </div>

      {expanded && (
        <div className="flex items-center justify-between gap-3 border-t border-border/60 px-3 py-2 sm:px-3.5">
          <p className="text-xs text-accent-muted">
            {value.length > 0 ? `${value.length}/${MAX_COMMENT_LENGTH}` : 'Be kind — this stays public.'}
          </p>
          <div className="flex items-center gap-1.5">
            {onCancel && (
              <button
                type="button"
                onClick={handleCancel}
                className="rounded-full px-3 py-1 text-sm font-medium text-accent-muted transition-colors hover:bg-surface-muted hover:text-accent"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isPending || !value.trim()}
              className="rounded-full bg-accent px-3.5 py-1 text-sm font-medium text-on-accent transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {isPending ? 'Posting…' : submitLabel}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="border-t border-border/60 px-3 py-2 text-sm text-danger-text sm:px-3.5" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

const CommentRow = ({
  comment,
  articleId,
  username,
  depth = 0,
  isLast = true,
}: {
  comment: ArticleCommentItem
  articleId: string
  username: string
  depth?: number
  isLast?: boolean
}) => {
  const [isEditing, setIsEditing] = useState(false)
  const [isReplying, setIsReplying] = useState(false)
  const [repliesExpanded, setRepliesExpanded] = useState(true)
  const [editBody, setEditBody] = useState(comment.body)
  const [replyBody, setReplyBody] = useState('')
  const [error, setError] = useState<string | null>(null)
  const currentUser = useAuthStore((state) => state.user)
  const updateMutation = useUpdateComment(articleId)
  const deleteMutation = useDeleteComment(articleId, username)
  const createMutation = useCreateComment(articleId, username)
  const likeMutation = useLikeComment(articleId)
  const unlikeMutation = useUnlikeComment(articleId)
  const isOwn = currentUser?.id === comment.author.id
  const replyCount = useMemo(() => countDescendants(comment), [comment])
  const hasReplies = comment.replies.length > 0
  const displayName = authorLabel(comment)
  const isTopLevel = depth === 0
  const likePending = likeMutation.isPending || unlikeMutation.isPending

  const handleToggleLike = () => {
    if (likePending) return
    if (comment.viewerHasLiked) {
      void unlikeMutation.mutateAsync(comment.id)
    } else {
      void likeMutation.mutateAsync(comment.id)
    }
  }

  const handleUpdate = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    try {
      await updateMutation.mutateAsync({ commentId: comment.id, body: editBody })
      setIsEditing(false)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not update comment.')
    }
  }

  const handleReply = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    try {
      await createMutation.mutateAsync({ body: replyBody, parentId: comment.id })
      setReplyBody('')
      setIsReplying(false)
      setRepliesExpanded(true)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not post reply.')
    }
  }

  const handleDelete = async () => {
    setError(null)
    try {
      await deleteMutation.mutateAsync(comment.id)
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not delete comment.')
    }
  }

  const authorLink = comment.author.username ? (
    <Link
      to={`/u/${comment.author.username}`}
      className="font-semibold text-accent transition-opacity hover:opacity-70"
    >
      {displayName}
    </Link>
  ) : (
    <span className="font-semibold text-accent">{displayName}</span>
  )

  return (
    <div className={cn(!isTopLevel && 'comment-thread-item relative pl-4')}>
      {!isTopLevel && (
        <>
          {/* Continuing stem for siblings below */}
          {!isLast && (
            <span className="comment-thread-stem" aria-hidden="true" />
          )}
          {/* Curved elbow into this reply */}
          <span className="comment-thread-curve" aria-hidden="true" />
        </>
      )}

      <article
        className={cn(
          isTopLevel &&
            'rounded-2xl border border-border/70 bg-surface-card p-3 shadow-sm sm:p-3.5',
          !isTopLevel && 'pb-2.5 pt-0.5',
        )}
      >
        <header className="flex items-start gap-2.5">
          {comment.author.username ? (
            <Link to={`/u/${comment.author.username}`} className="shrink-0" tabIndex={-1}>
              <Avatar
                name={displayName}
                avatarUrl={comment.author.avatarUrl}
                size="sm"
              />
            </Link>
          ) : (
            <Avatar
              name={displayName}
              avatarUrl={comment.author.avatarUrl}
              size="sm"
            />
          )}
          <div className="min-w-0 pt-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              {authorLink}
              {comment.isAuthor && (
                <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-accent">
                  Author
                </span>
              )}
              <span className="text-accent-muted/50" aria-hidden="true">
                ·
              </span>
              <time dateTime={comment.createdAt} className="text-accent-muted">
                {formatRelativeTime(comment.createdAt)}
              </time>
            </div>
          </div>
        </header>

        {isEditing ? (
          <form onSubmit={(event) => void handleUpdate(event)} className="mt-2 space-y-2 pl-0 sm:pl-9">
            <textarea
              value={editBody}
              onChange={(event) => setEditBody(event.target.value)}
              rows={3}
              maxLength={MAX_COMMENT_LENGTH}
              aria-label="Edit comment"
              autoFocus
              className="w-full resize-none rounded-xl border border-border bg-surface px-3 py-2 text-[15px] leading-relaxed text-accent outline-none focus:border-accent"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false)
                  setEditBody(comment.body)
                }}
                className="rounded-full px-3 py-1 text-sm font-medium text-accent-muted transition-colors hover:bg-surface-muted hover:text-accent"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updateMutation.isPending || !editBody.trim()}
                className="rounded-full bg-accent px-3.5 py-1 text-sm font-medium text-on-accent disabled:opacity-40"
              >
                Save
              </button>
            </div>
          </form>
        ) : (
          <p
            className={cn(
              'mt-1.5 whitespace-pre-wrap text-[15px] leading-[1.6] text-accent',
              'sm:pl-9',
            )}
          >
            {comment.body}
          </p>
        )}

        <div
          className={cn(
            'mt-1.5 flex flex-wrap items-center gap-0.5',
            'sm:pl-9',
          )}
        >
          <button
            type="button"
            aria-label={comment.viewerHasLiked ? 'Unlike comment' : 'Like comment'}
            aria-pressed={comment.viewerHasLiked}
            tabIndex={0}
            disabled={likePending}
            onClick={handleToggleLike}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium transition-colors disabled:opacity-50',
              comment.viewerHasLiked
                ? 'text-danger-text hover:bg-danger-bg'
                : 'text-accent-muted hover:bg-surface-muted hover:text-accent',
            )}
          >
            <HeartIcon filled={comment.viewerHasLiked} />
            {comment.likeCount > 0 ? formatCompactCount(comment.likeCount) : 'Like'}
          </button>
          <button
            type="button"
            aria-label="Reply to comment"
            tabIndex={0}
            onClick={() => setIsReplying((value) => !value)}
            className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium text-accent-muted transition-colors hover:bg-surface-muted hover:text-accent"
          >
            <ReplyIcon />
            Reply
          </button>
          {hasReplies && (
            <button
              type="button"
              aria-label={repliesExpanded ? 'Collapse replies' : 'Expand replies'}
              aria-expanded={repliesExpanded}
              tabIndex={0}
              onClick={() => setRepliesExpanded((value) => !value)}
              className="rounded-full px-2 py-1 text-xs font-medium text-accent-muted transition-colors hover:bg-surface-muted hover:text-accent"
            >
              {repliesExpanded
                ? `Hide ${replyCount} ${replyCount === 1 ? 'reply' : 'replies'}`
                : `${replyCount} ${replyCount === 1 ? 'reply' : 'replies'}`}
            </button>
          )}
          {isOwn && !isEditing && (
            <button
              type="button"
              aria-label="Edit comment"
              tabIndex={0}
              onClick={() => setIsEditing(true)}
              className="rounded-full px-2 py-1 text-xs font-medium text-accent-muted transition-colors hover:bg-surface-muted hover:text-accent"
            >
              Edit
            </button>
          )}
          {comment.canDelete && (
            <button
              type="button"
              aria-label="Delete comment"
              tabIndex={0}
              onClick={() => void handleDelete()}
              disabled={deleteMutation.isPending}
              className="rounded-full px-2 py-1 text-xs font-medium text-accent-muted transition-colors hover:bg-danger-bg hover:text-danger-text disabled:opacity-50"
            >
              Delete
            </button>
          )}
        </div>

        {error && (
          <p
            className={cn('mt-1.5 text-xs text-danger-text', 'sm:pl-9')}
            role="alert"
          >
            {error}
          </p>
        )}

        {isReplying && (
          <div className={cn('mt-2.5', 'sm:pl-9')}>
            <Composer
              value={replyBody}
              onChange={setReplyBody}
              onSubmit={(event) => void handleReply(event)}
              onCancel={() => {
                setIsReplying(false)
                setReplyBody('')
              }}
              isPending={createMutation.isPending}
              error={null}
              placeholder={`Reply to ${displayName}…`}
              submitLabel="Reply"
              autoFocus
              compact
            />
          </div>
        )}

        {hasReplies && repliesExpanded && (
          <div className={cn('mt-2', 'sm:ml-9')}>
            {comment.replies.map((reply, index) => (
              <CommentRow
                key={reply.id}
                comment={reply}
                articleId={articleId}
                username={username}
                depth={depth + 1}
                isLast={index === comment.replies.length - 1}
              />
            ))}
          </div>
        )}
      </article>
    </div>
  )
}

export const CommentsSection = ({ articleId, username, commentCount }: CommentsSectionProps) => {
  const [body, setBody] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { data: comments = [], isLoading, isError } = useArticleComments(articleId)
  const createMutation = useCreateComment(articleId, username)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    try {
      await createMutation.mutateAsync({ body })
      setBody('')
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not post comment.')
    }
  }

  return (
    <section className="mt-10" aria-labelledby="comments-heading">
      <div className="mb-4 flex items-baseline gap-2">
        <h2 id="comments-heading" className="text-xl font-semibold tracking-tight text-accent">
          Responses
        </h2>
        <span className="text-base font-normal text-accent-muted">({commentCount})</span>
      </div>

      <Composer
        value={body}
        onChange={setBody}
        onSubmit={(event) => void handleSubmit(event)}
        onCancel={() => {
          setBody('')
          setError(null)
        }}
        isPending={createMutation.isPending}
        error={error}
      />

      <div className="mt-5 space-y-3">
        {isLoading && (
          <div className="space-y-3" aria-busy="true" aria-label="Loading responses">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="animate-pulse rounded-2xl border border-border/50 bg-surface-card p-3.5"
              >
                <div className="flex gap-2.5">
                  <div className="h-7 w-7 rounded-full bg-surface-muted" />
                  <div className="flex-1 space-y-2 pt-1">
                    <div className="h-3 w-28 rounded bg-surface-muted" />
                    <div className="h-3 w-full max-w-md rounded bg-surface-muted" />
                    <div className="h-3 w-2/3 rounded bg-surface-muted" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {isError && (
          <p className="rounded-2xl border border-danger-bg bg-danger-bg/40 px-3.5 py-2.5 text-sm text-danger-text">
            Could not load responses.
          </p>
        )}
        {!isLoading && !isError && comments.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border px-5 py-8 text-center">
            <p className="text-sm font-medium text-accent">No responses yet</p>
            <p className="mt-1 text-sm text-accent-muted">
              Share your thoughts and start the conversation.
            </p>
          </div>
        )}
        {comments.map((comment) => (
          <CommentRow
            key={comment.id}
            comment={comment}
            articleId={articleId}
            username={username}
          />
        ))}
      </div>
    </section>
  )
}
