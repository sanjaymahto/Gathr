import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BOOKMARK_PLATFORM_LABELS,
  detectBookmarkPlatform,
  isArticleNew,
  parseYouTubeVideo,
  type ArticleWithRelations,
} from '@gathr/shared'
import { useFavoriteArticle, useSaveArticle } from '../../hooks/useArticles'
import { useUiStore } from '../../stores/uiStore'
import {
  getArticleCoverImage,
  getFaviconUrl,
  getSourceInitial,
  getSourceLabel,
} from '../../lib/articleMedia'
import {
  cn,
  formatDate,
  getArticleCardDate,
  getArticleDescription,
} from '../../lib/utils'
import { BookmarkNoteModal } from '../bookmarks/BookmarkNoteModal'
import { CommentCount } from '../engagement/CommentCount'
import { Avatar } from '../profile/Avatar'
import { ArticleCoverPlaceholder } from './ArticleCoverPlaceholder'

type ArticleCardProps = {
  article: ArticleWithRelations
  variant?: 'card' | 'list'
}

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

const NoteIcon = ({ filled }: { filled: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={filled ? 2.25 : 2}
    className="h-4 w-4 shrink-0"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
    />
  </svg>
)

export const ArticleCard = ({ article, variant = 'card' }: ArticleCardProps) => {
  const isList = variant === 'list'
  const showSavedOnly = useUiStore((state) => state.showSavedOnly)
  const showFavoritesOnly = useUiStore((state) => state.showFavoritesOnly)
  const saveMutation = useSaveArticle()
  const favoriteMutation = useFavoriteArticle()
  const [coverFailed, setCoverFailed] = useState(false)
  const [faviconFailed, setFaviconFailed] = useState(false)
  const [isNoteOpen, setIsNoteOpen] = useState(false)
  const [clusterExpanded, setClusterExpanded] = useState(false)

  const coverImage = getArticleCoverImage(article)
  const faviconUrl = getFaviconUrl(article.url)
  const sourceLabel = getSourceLabel(article, showSavedOnly)
  const showPlaceholder = !coverImage || coverFailed
  const description = getArticleDescription(article)
  const cardDate = getArticleCardDate(article, showSavedOnly, showFavoritesOnly)
  const bookmarkPlatform = detectBookmarkPlatform(article.url)
  const youtubeVideo =
    parseYouTubeVideo(article.url) ??
    (article.canonicalUrl ? parseYouTubeVideo(article.canonicalUrl) : null)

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

  const handleOpenNote = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setIsNoteOpen(true)
  }

  const handleOpenNoteKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      event.stopPropagation()
      setIsNoteOpen(true)
    }
  }

  const handleCloseNote = () => {
    setIsNoteOpen(false)
  }

  const showNoteButton = showFavoritesOnly || (showSavedOnly && article.isSaved)
  const isWriterArticle = Boolean(article.profileUsername)
  // Bookmarks: New until opened in Gathr. Feed: New only for recent unopened items.
  const showNewPill = showSavedOnly ? !article.isOpened : isArticleNew(article)
  const writerName = article.author ?? article.profileUsername ?? 'Writer'
  const articleHref = isWriterArticle
    ? `/u/${article.profileUsername}/articles/${article.id}`
    : `/articles/${article.id}`
  const relatedArticles = article.relatedArticles ?? []
  const clusterSize = article.clusterSize ?? 1 + relatedArticles.length
  const hasCluster = clusterSize > 1 || relatedArticles.length > 0

  const handleToggleCluster = (event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setClusterExpanded((open) => !open)
  }

  const handleToggleClusterKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      event.stopPropagation()
      setClusterExpanded((open) => !open)
    }
  }

  const actionButtons = (
    <div className="flex shrink-0 items-center gap-3">
      {cardDate.value && (
        <time
          dateTime={cardDate.value}
          className="text-xs text-accent-muted"
          title={`${cardDate.label} ${formatDate(cardDate.value)}`}
        >
          {formatDate(cardDate.value)}
        </time>
      )}

      <div className="flex items-center gap-1">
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

        {showNoteButton && (
          <button
            type="button"
            aria-label={article.note ? 'Edit reading note' : 'Add reading note'}
            aria-pressed={Boolean(article.note)}
            tabIndex={0}
            onClick={handleOpenNote}
            onKeyDown={handleOpenNoteKeyDown}
            className={cn(
              'neo-icon neo-focus flex h-7 w-7 items-center justify-center rounded-full transition-colors',
              article.note
                ? 'bg-sky-500 text-white ring-2 ring-sky-500/30 hover:bg-sky-600'
                : 'text-accent-muted hover:text-accent',
            )}
          >
            <NoteIcon filled={Boolean(article.note)} />
          </button>
        )}
      </div>
    </div>
  )

  const coverMedia = (
    <div
      className={cn(
        'relative overflow-hidden bg-surface-muted',
        isList
          ? 'aspect-square w-24 shrink-0 sm:w-32 md:w-36'
          : 'aspect-video',
      )}
    >
      {showPlaceholder ? (
        <ArticleCoverPlaceholder article={article} showSavedOnly={showSavedOnly} />
      ) : (
        <img
          src={coverImage}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          onError={() => setCoverFailed(true)}
        />
      )}

      {!isList && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
      )}

      {isWriterArticle && (
        <span
          className={cn(
            'absolute rounded-md bg-accent font-semibold uppercase tracking-[0.08em] text-on-accent',
            isList
              ? 'left-1.5 top-1.5 px-1.5 py-0.5 text-[9px]'
              : 'left-3 top-3 px-2 py-0.5 text-[10px]',
          )}
        >
          Writer
        </span>
      )}

      {!isWriterArticle && bookmarkPlatform && (
        <span
          className={cn(
            'absolute rounded-md bg-black/70 font-semibold uppercase tracking-[0.08em] text-white',
            isList
              ? 'left-1.5 top-1.5 px-1.5 py-0.5 text-[9px]'
              : 'left-3 top-3 px-2 py-0.5 text-[10px]',
          )}
        >
          {BOOKMARK_PLATFORM_LABELS[bookmarkPlatform]}
        </span>
      )}

      {youtubeVideo && !isList && (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/70 text-white shadow-lg">
            <svg viewBox="0 0 24 24" className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true">
              <path d="M8 5.14v13.72L19.06 12 8 5.14z" />
            </svg>
          </span>
        </span>
      )}

      {showNewPill && (
        <span
          className={cn(
            'absolute rounded-full bg-neutral-500 font-semibold uppercase tracking-[0.08em] text-white shadow-sm',
            isList
              ? 'right-1.5 top-1.5 px-1.5 py-0.5 text-[9px]'
              : cn(
                  'top-3 px-2.5 py-0.5 text-[10px]',
                  isWriterArticle || bookmarkPlatform ? 'right-3' : 'left-3',
                ),
          )}
        >
          New
        </span>
      )}
    </div>
  )

  const writerLink =
    isWriterArticle && article.profileUsername ? (
      <Link
        to={`/u/${article.profileUsername}`}
        onClick={(event) => event.stopPropagation()}
        className="-mx-1 flex min-w-0 items-center gap-2.5 rounded-lg px-1 py-0.5 transition-colors hover:bg-surface-muted"
        aria-label={`View ${writerName}'s profile`}
      >
        <Avatar
          name={writerName}
          avatarUrl={article.profileAvatarUrl}
          size="sm"
          className="ring-2 ring-border"
        />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-accent">{writerName}</span>
          <span className="block truncate text-xs text-accent-muted">
            @{article.profileUsername}
          </span>
        </span>
      </Link>
    ) : null

  const titleLink = (
    <Link
      to={articleHref}
      className={cn(
        'line-clamp-2 leading-snug text-accent transition-colors hover:underline',
        isWriterArticle
          ? 'font-serif text-[1.05rem] font-medium tracking-tight'
          : 'text-base font-semibold',
      )}
    >
      {article.title}
    </Link>
  )

  const sourceMeta = isWriterArticle ? (
    <CommentCount count={article.commentCount} className="text-xs" />
  ) : (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex min-w-0 items-center gap-2">
        {!faviconFailed && faviconUrl ? (
          <img
            src={faviconUrl}
            alt=""
            width={16}
            height={16}
            className="h-4 w-4 shrink-0 rounded-sm object-contain"
            onError={() => setFaviconFailed(true)}
          />
        ) : (
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-surface-muted text-xs font-bold text-accent-muted">
            {getSourceInitial(sourceLabel)}
          </span>
        )}
        <span className="truncate text-sm text-accent-muted">{sourceLabel}</span>
      </div>
      {hasCluster && (
        <button
          type="button"
          aria-expanded={clusterExpanded}
          aria-label={
            clusterExpanded
              ? 'Hide other sources for this story'
              : `Show ${relatedArticles.length} more sources for this story`
          }
          tabIndex={0}
          onClick={handleToggleCluster}
          onKeyDown={handleToggleClusterKeyDown}
          className="w-fit text-left text-xs font-medium text-accent underline-offset-2 hover:underline"
        >
          {clusterExpanded
            ? 'Hide other sources'
            : `+${relatedArticles.length || clusterSize - 1} more source${
                (relatedArticles.length || clusterSize - 1) === 1 ? '' : 's'
              }`}
        </button>
      )}
    </div>
  )

  const clusterList =
    hasCluster && clusterExpanded && relatedArticles.length > 0 ? (
      <ul className="mt-2 space-y-1.5 rounded-xl bg-surface-muted/60 px-3 py-2">
        {relatedArticles.map((related) => (
          <li key={related.id} className="min-w-0">
            <Link
              to={`/articles/${related.id}`}
              onClick={(event) => event.stopPropagation()}
              className="flex min-w-0 items-center justify-between gap-2 text-xs text-accent hover:underline"
            >
              <span className="truncate font-medium">{related.source.name}</span>
              <span className="shrink-0 text-accent-muted">Open</span>
            </Link>
          </li>
        ))}
      </ul>
    ) : null

  return (
    <>
      <BookmarkNoteModal
        isOpen={isNoteOpen}
        articleId={article.id}
        articleTitle={article.title}
        initialNote={article.note}
        isSaved={article.isSaved}
        onClose={handleCloseNote}
      />

      <article
        className={cn(
          'neo-card group overflow-hidden rounded-2xl',
          isList ? 'flex flex-row' : 'flex flex-col',
        )}
      >
        {coverMedia}

        <div
          className={cn(
            'flex min-w-0 flex-1 flex-col',
            isList ? 'gap-1.5 p-3 sm:gap-2 sm:p-4' : 'gap-2.5 p-4 sm:p-5',
          )}
        >
          {writerLink}
          {titleLink}

          {!isList && description && (
            <p className="line-clamp-2 text-sm leading-relaxed text-accent-muted">{description}</p>
          )}

          {/* Why it matters is hidden until real AI summaries land.
          {!isList && article.summary?.whyItMatters?.trim() && (
            <p className="line-clamp-2 border-l-2 border-accent/30 pl-3 text-sm leading-relaxed text-accent">
              <span className="font-medium text-accent-muted">Why it matters · </span>
              {article.summary.whyItMatters.trim()}
            </p>
          )}
          */}

          {(showSavedOnly || showFavoritesOnly) && article.note && (
            <p
              className={cn(
                'rounded-lg border border-sky-200/70 bg-sky-50/90 px-3 py-2 text-sm leading-relaxed text-sky-950 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-100',
                isList ? 'line-clamp-1' : 'line-clamp-2',
              )}
            >
              {article.note}
            </p>
          )}

          <div
            className={cn(
              'mt-auto flex items-end gap-3',
              isList ? 'pt-1' : 'pt-2',
              isWriterArticle && article.commentCount <= 0 ? 'justify-end' : 'justify-between',
            )}
          >
            {sourceMeta}
            {actionButtons}
          </div>

          {clusterList}
        </div>
      </article>
    </>
  )
}
