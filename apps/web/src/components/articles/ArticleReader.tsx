import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BOOKMARK_PLATFORM_LABELS,
  detectBookmarkPlatform,
  MY_SPACE_TAG,
  type ArticleDetail,
} from '@gathr/shared'
import {
  useSaveArticle,
  useFavoriteArticle,
  useUpdateReadProgress,
} from '../../hooks/useArticles'
import { MarkdownBody } from '../myspace/MarkdownBody'
import { cn, formatDate, getArticleDescription } from '../../lib/utils'
import { PlatformBookmarkView } from './PlatformBookmarkView'

type ArticleReaderProps = {
  article: ArticleDetail
}

const looksLikeHtml = (value: string) => /<\/?[a-z][\s\S]*>/i.test(value)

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
      d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.563.563 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
    />
  </svg>
)

export const ArticleReader = ({ article }: ArticleReaderProps) => {
  const saveMutation = useSaveArticle()
  const favoriteMutation = useFavoriteArticle()
  const progressMutation = useUpdateReadProgress()
  const scrollRef = useRef<HTMLDivElement>(null)
  const lastSentProgress = useRef(article.readProgress ?? 0)
  const [scrollProgress, setScrollProgress] = useState(article.readProgress ?? 0)

  const description = getArticleDescription(article)
  const fullContent = article.content?.trim() ?? ''
  const excerpt = article.excerpt?.trim() ?? ''
  const isMySpaceArticle = article.tags.includes(MY_SPACE_TAG)
  const bookmarkPlatform = detectBookmarkPlatform(article.url)
  const isPlatformBookmark = !isMySpaceArticle && bookmarkPlatform !== null
  const originalSiteLabel = bookmarkPlatform
    ? BOOKMARK_PLATFORM_LABELS[bookmarkPlatform]
    : 'original site'
  const hasFullContent = fullContent.length > 0
  // Prefer stored article body; never use AI summary as the main body (shown separately)
  const body = hasFullContent ? fullContent : ''
  const previewText = !hasFullContent && excerpt && excerpt !== description ? excerpt : null

  useEffect(() => {
    lastSentProgress.current = article.readProgress ?? 0
    setScrollProgress(article.readProgress ?? 0)
  }, [article.id, article.readProgress])

  useEffect(() => {
    const root = scrollRef.current
    if (!root) return

    let frame = 0

    const syncProgress = () => {
      const maxScroll = root.scrollHeight - root.clientHeight
      const next =
        maxScroll <= 0
          ? 100
          : Math.min(100, Math.max(0, Math.round((root.scrollTop / maxScroll) * 100)))

      setScrollProgress(next)

      // Only send when progress increases by at least 5%, or hits 100
      if (next >= 100 || next >= lastSentProgress.current + 5) {
        lastSentProgress.current = next
        progressMutation.mutate({ articleId: article.id, progress: next })
      }
    }

    const handleScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(syncProgress)
    }

    root.addEventListener('scroll', handleScroll, { passive: true })
    // Initial measure for short articles
    syncProgress()

    return () => {
      cancelAnimationFrame(frame)
      root.removeEventListener('scroll', handleScroll)
    }
    // progressMutation identity changes; track article id only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article.id])

  const handleSave = () => {
    saveMutation.mutate({ articleId: article.id, saved: article.isSaved })
  }

  const handleFavorite = () => {
    favoriteMutation.mutate({ articleId: article.id, favorite: article.isFavorite })
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur">
        <div
          className="h-0.5 bg-accent/20"
          role="progressbar"
          aria-valuenow={scrollProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Reading progress"
        >
          <div
            className="h-full bg-accent transition-[width] duration-150 ease-out"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {!isMySpaceArticle ? (
            <a
              href={article.url}
              target="_blank"
              rel="noreferrer"
              className="neo-sm neo-press neo-focus truncate rounded-xl px-3 py-2 text-sm font-medium text-accent"
            >
              {bookmarkPlatform
                ? `Open on ${BOOKMARK_PLATFORM_LABELS[bookmarkPlatform]}`
                : 'Open original'}
            </a>
          ) : (
            <span className="text-sm text-accent-muted">My Space</span>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={article.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
              aria-pressed={article.isFavorite}
              tabIndex={0}
              onClick={handleFavorite}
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
              onClick={handleSave}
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

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 flex flex-wrap items-center gap-3 text-sm text-accent-muted">
            <Link
              to="/"
              className="font-medium text-accent transition-colors hover:text-accent-muted"
            >
              ← Back to feed
            </Link>
            <span aria-hidden="true">·</span>
            {article.profileUsername ? (
              <Link
                to={`/u/${article.profileUsername}`}
                className="font-medium text-accent transition-colors hover:text-accent-muted"
              >
                @{article.profileUsername}
              </Link>
            ) : (
              <span>{article.source.name}</span>
            )}
            {article.publishedAt && (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
              </>
            )}
          </div>

          <h1 className="text-2xl font-semibold leading-tight text-accent sm:text-3xl">
            {article.title}
          </h1>

          {article.author && (
            <p className="mt-2 text-sm text-accent-muted">By {article.author}</p>
          )}

          {article.summary && (
            <div className="mt-6 space-y-4 rounded-2xl border border-border bg-surface-card p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-accent-muted">
                  AI Summary
                </p>
                <p className="mt-2 text-sm leading-relaxed text-accent">{article.summary.summary}</p>
              </div>
              {/* Why it matters is hidden until real AI summaries land.
              {article.summary.whyItMatters?.trim() && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-accent-muted">
                    Why it matters
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-accent-muted">
                    {article.summary.whyItMatters}
                  </p>
                </div>
              )}
              */}
            </div>
          )}

          {isPlatformBookmark ? (
            <PlatformBookmarkView article={article} />
          ) : body ? (
            isMySpaceArticle ? (
              <MarkdownBody content={body} className="mt-8" />
            ) : looksLikeHtml(body) ? (
              <article
                className="prose prose-sm mt-8 max-w-none text-accent prose-headings:text-accent prose-p:text-accent-muted prose-a:text-accent"
                dangerouslySetInnerHTML={{ __html: body }}
              />
            ) : (
              <article className="mt-8 whitespace-pre-wrap text-sm leading-7 text-accent-muted">
                {body}
              </article>
            )
          ) : (
            <div className="mt-8 space-y-4 rounded-2xl border border-dashed border-border px-5 py-8 text-center">
              {previewText && (
                <p className="mx-auto max-w-xl text-left text-sm leading-relaxed text-accent-muted">
                  {previewText}
                </p>
              )}
              <p className="text-sm text-accent-muted">
                Full article text isn&apos;t available in Gathr for this source.
              </p>
              {!isMySpaceArticle && (
                <a
                  href={article.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-on-accent transition-opacity hover:opacity-90"
                >
                  Continue on original site
                </a>
              )}
            </div>
          )}

          {!isMySpaceArticle && (hasFullContent || isPlatformBookmark) && (
            <div className="mt-10 border-t border-border pt-6">
              <a
                href={article.url}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-accent underline-offset-2 hover:underline"
              >
                View on {originalSiteLabel} →
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
