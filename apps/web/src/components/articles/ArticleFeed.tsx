import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArticleCard } from './ArticleCard'
import { EmptyState } from './EmptyState'
import { useArticles } from '../../hooks/useArticles'
import { cn } from '../../lib/utils'
import { useUiStore } from '../../stores/uiStore'

type ArticleFeedProps = {
  scrollRootRef?: React.RefObject<HTMLElement | null>
}

const ArticleSkeleton = ({ variant = 'card' }: { variant?: 'card' | 'list' }) => {
  if (variant === 'list') {
    return (
      <div className="neo-card flex animate-pulse overflow-hidden rounded-2xl">
        <div className="aspect-square w-24 shrink-0 bg-gradient-to-br from-surface-muted via-surface to-surface-muted sm:w-32 md:w-36" />
        <div className="flex flex-1 flex-col justify-center gap-2 p-3 sm:p-4">
          <div className="h-4 w-4/5 rounded bg-surface-muted" />
          <div className="h-3 w-1/2 rounded bg-surface-muted" />
          <div className="mt-1 flex items-center justify-between gap-2">
            <div className="h-3 w-1/4 rounded bg-surface-muted" />
            <div className="h-3 w-16 rounded bg-surface-muted" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="neo-card animate-pulse overflow-hidden rounded-2xl">
      <div className="relative aspect-video overflow-hidden bg-gradient-to-br from-surface-muted via-surface to-surface-muted">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.08),transparent_45%)]" />
        <div className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white/10" />
      </div>
      <div className="space-y-2 p-4">
        <div className="h-4 w-full rounded bg-surface-muted" />
        <div className="h-4 w-4/5 rounded bg-surface-muted" />
        <div className="h-3 w-full rounded bg-surface-muted" />
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="h-3 w-1/3 rounded bg-surface-muted" />
          <div className="h-3 w-16 rounded bg-surface-muted" />
        </div>
      </div>
    </div>
  )
}

export const ArticleFeed = ({ scrollRootRef }: ArticleFeedProps) => {
  const navigate = useNavigate()
  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useArticles()

  const openSaveBookmark = useUiStore((state) => state.openSaveBookmark)
  const showSavedOnly = useUiStore((state) => state.showSavedOnly)
  const showFavoritesOnly = useUiStore((state) => state.showFavoritesOnly)
  const searchQuery = useUiStore((state) => state.searchQuery)
  const setSearchQuery = useUiStore((state) => state.setSearchQuery)
  const setSelectedCategory = useUiStore((state) => state.setSelectedCategory)
  const articleViewMode = useUiStore((state) => state.articleViewMode)
  const isList = articleViewMode === 'list'

  const loadMoreRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const sentinel = loadMoreRef.current
    if (!sentinel || !hasNextPage || isFetchingNextPage) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchNextPage()
        }
      },
      {
        root: scrollRootRef?.current ?? null,
        rootMargin: '200px',
      },
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, scrollRootRef])

  const feedLayoutClass = isList
    ? 'flex flex-col gap-3 p-1'
    : 'grid grid-cols-1 gap-5 p-1 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4'

  if (isLoading) {
    return (
      <div className={feedLayoutClass}>
        {Array.from({ length: isList ? 6 : 8 }).map((_, index) => (
          <ArticleSkeleton key={index} variant={articleViewMode} />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <EmptyState
        title="Could not load articles"
        description="Check that the API is running and try again."
        actionLabel="Retry"
        onAction={() => refetch()}
      />
    )
  }

  const articles = data?.pages.flatMap((page) => page.data) ?? []
  const totalCount = data?.pages[0]?.meta?.total ?? articles.length

  if (articles.length === 0) {
    const isSearching = Boolean(searchQuery)

    return (
      <EmptyState
        title={
          isSearching
            ? 'No results found'
            : showSavedOnly
              ? 'No bookmarks yet'
              : showFavoritesOnly
                ? 'No favourites yet'
                : 'No articles yet'
        }
        description={
          isSearching
            ? `No articles match "${searchQuery}". Try a different search term.`
            : showSavedOnly
              ? 'Save articles from the feed or paste any URL to read later.'
              : showFavoritesOnly
                ? 'Star articles from the feed to collect your best reads here.'
                : 'Add a source to start building your personalized tech radar.'
        }
        actionLabel={
          isSearching
            ? 'Clear search'
            : showSavedOnly
              ? 'Save a link'
              : showFavoritesOnly
                ? 'Browse feed'
                : 'Add your first source'
        }
        onAction={
          isSearching
            ? () => setSearchQuery('')
            : showSavedOnly
              ? openSaveBookmark
              : showFavoritesOnly
                ? () => {
                    setSelectedCategory('ALL')
                    navigate('/')
                  }
                : () => navigate('/sources?mode=add')
        }
      />
    )
  }

  return (
    <div>
      <p className="mb-4 text-sm text-accent-muted">
        Showing {articles.length} of {totalCount} stories
      </p>

      <div className={feedLayoutClass}>
        {articles.map((article) => (
          <ArticleCard key={article.id} article={article} variant={articleViewMode} />
        ))}
      </div>

      <div ref={loadMoreRef} className="h-1" aria-hidden="true" />

      {isFetchingNextPage && (
        <div className={cn('mt-4', feedLayoutClass)}>
          {Array.from({ length: isList ? 3 : 4 }).map((_, index) => (
            <ArticleSkeleton key={index} variant={articleViewMode} />
          ))}
        </div>
      )}

      {!hasNextPage && articles.length > 0 && (
        <p className="py-6 text-center text-sm text-accent-muted">You&apos;ve reached the end</p>
      )}
    </div>
  )
}
