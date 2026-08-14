import { useEffect, useMemo, useState } from 'react'
import {
  ARTICLE_SORT_OPTIONS,
  ArticleSort,
  BOOKMARK_SORT_OPTIONS,
  FAVORITE_SORT_OPTIONS,
  FEED_MODE_OPTIONS,
  FeedMode,
} from '@gathr/shared'
import { useArticles } from '../../hooks/useArticles'
import { filterSourcesForCategory, useSources } from '../../hooks/useSources'
import { cn } from '../../lib/utils'
import { useUiStore, type ArticleViewMode } from '../../stores/uiStore'

const GridViewIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    className="h-4 w-4"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"
    />
  </svg>
)

const ListViewIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    className="h-4 w-4"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
    />
  </svg>
)

export const FeedToolbar = () => {
  const { refetch, isRefetching } = useArticles()
  const { data: sources = [] } = useSources()
  const selectedCategory = useUiStore((state) => state.selectedCategory)
  const selectedBookmarkCategory = useUiStore((state) => state.selectedBookmarkCategory)
  const selectedFavoriteCategory = useUiStore((state) => state.selectedFavoriteCategory)
  const selectedSourceId = useUiStore((state) => state.selectedSourceId)
  const showSavedOnly = useUiStore((state) => state.showSavedOnly)
  const showFavoritesOnly = useUiStore((state) => state.showFavoritesOnly)
  const feedMode = useUiStore((state) => state.feedMode)
  const searchQuery = useUiStore((state) => state.searchQuery)
  const articleSort = useUiStore((state) => state.articleSort)
  const articleViewMode = useUiStore((state) => state.articleViewMode)
  const setSearchQuery = useUiStore((state) => state.setSearchQuery)
  const setArticleSort = useUiStore((state) => state.setArticleSort)
  const setArticleViewMode = useUiStore((state) => state.setArticleViewMode)
  const setFeedMode = useUiStore((state) => state.setFeedMode)
  const setSelectedSourceId = useUiStore((state) => state.setSelectedSourceId)

  const isMainFeed = !showSavedOnly && !showFavoritesOnly

  const activeCategory = showSavedOnly
    ? selectedBookmarkCategory
    : showFavoritesOnly
      ? selectedFavoriteCategory
      : selectedCategory
  const categorySources = useMemo(
    () => filterSourcesForCategory(sources, activeCategory),
    [sources, activeCategory],
  )
  const showSourceFilter = categorySources.length >= 2

  const [inputValue, setInputValue] = useState(searchQuery)

  useEffect(() => {
    setInputValue(searchQuery)
  }, [searchQuery])

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(inputValue.trim())
    }, 300)

    return () => clearTimeout(timer)
  }, [inputValue, setSearchQuery])

  useEffect(() => {
    if (selectedSourceId === 'ALL') return

    const isValidSelection = categorySources.some((source) => source.id === selectedSourceId)
    if (!isValidSelection) {
      setSelectedSourceId('ALL')
    }
  }, [categorySources, selectedSourceId, setSelectedSourceId])

  const sortOptions = showSavedOnly
    ? BOOKMARK_SORT_OPTIONS
    : showFavoritesOnly
      ? FAVORITE_SORT_OPTIONS
      : ARTICLE_SORT_OPTIONS

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(event.target.value)
  }

  const handleClearSearch = () => {
    setInputValue('')
    setSearchQuery('')
  }

  const handleSortChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setArticleSort(event.target.value as ArticleSort)
  }

  const handleSourceChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value
    setSelectedSourceId(value === 'ALL' ? 'ALL' : value)
  }

  const handleRefreshFeed = () => {
    refetch()
  }

  const handleFeedModeKeyDown = (event: React.KeyboardEvent, mode: FeedMode) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setFeedMode(mode)
    }
  }

  const handleViewModeKeyDown = (event: React.KeyboardEvent, mode: ArticleViewMode) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setArticleViewMode(mode)
    }
  }

  return (
    <div className="flex shrink-0 flex-col gap-3 border-b border-border pb-4">
      {isMainFeed && (
        <div className="flex gap-1" role="tablist" aria-label="Feed mode">
          {FEED_MODE_OPTIONS.map((option) => {
            const isActive = feedMode === option.value
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show ${option.label} feed`}
                tabIndex={0}
                onClick={() => setFeedMode(option.value)}
                onKeyDown={(event) => handleFeedModeKeyDown(event, option.value)}
                className={
                  isActive
                    ? 'neo-sm rounded-xl px-3 py-2 text-sm font-semibold text-accent'
                    : 'rounded-xl px-3 py-2 text-sm font-medium text-accent-muted transition-colors hover:bg-surface-muted hover:text-accent'
                }
              >
                {option.label}
              </button>
            )
          })}
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
        <div className="relative min-w-0 w-full flex-1">
          <label htmlFor="article-search" className="sr-only">
            Search articles or people
          </label>
          <input
            id="article-search"
            type="search"
            value={inputValue}
            onChange={handleSearchChange}
            placeholder="Search articles or people..."
            aria-label="Search articles or people"
            className="neo-inset neo-focus w-full rounded-xl py-2.5 pl-3 pr-9 text-sm text-accent outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
          />
          {inputValue && (
            <button
              type="button"
              aria-label="Clear search"
              tabIndex={0}
              onClick={handleClearSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-sm text-accent-muted hover:bg-surface-muted hover:text-accent"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:gap-3">
          {showSourceFilter && (
            <div className="flex min-w-0 items-center gap-2">
              <label htmlFor="article-source" className="shrink-0 text-sm font-medium text-accent-muted">
                Source
              </label>
              <select
                id="article-source"
                value={selectedSourceId}
                onChange={handleSourceChange}
                aria-label="Filter by source"
                className="neo-inset neo-focus h-10 w-auto min-w-[9rem] max-w-[14rem] rounded-xl px-3 text-sm text-accent outline-none"
              >
                <option value="ALL">All sources</option>
                {categorySources.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex min-w-0 items-center gap-2">
            <label htmlFor="article-sort" className="shrink-0 text-sm font-medium text-accent-muted">
              Sort
            </label>
            <select
              id="article-sort"
              value={articleSort}
              onChange={handleSortChange}
              aria-label="Sort articles"
              className="neo-inset neo-focus h-10 w-auto min-w-[9rem] max-w-[14rem] rounded-xl px-3 text-sm text-accent outline-none"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div
            className="neo-inset flex h-10 items-center rounded-xl p-0.5"
            role="group"
            aria-label="Article layout"
          >
            <button
              type="button"
              aria-label="Card view"
              aria-pressed={articleViewMode === 'card'}
              tabIndex={0}
              onClick={() => setArticleViewMode('card')}
              onKeyDown={(event) => handleViewModeKeyDown(event, 'card')}
              className={cn(
                'neo-focus flex h-9 w-9 items-center justify-center rounded-[0.65rem] transition-colors',
                articleViewMode === 'card'
                  ? 'neo-sm text-accent'
                  : 'text-accent-muted hover:text-accent',
              )}
            >
              <GridViewIcon />
            </button>
            <button
              type="button"
              aria-label="List view"
              aria-pressed={articleViewMode === 'list'}
              tabIndex={0}
              onClick={() => setArticleViewMode('list')}
              onKeyDown={(event) => handleViewModeKeyDown(event, 'list')}
              className={cn(
                'neo-focus flex h-9 w-9 items-center justify-center rounded-[0.65rem] transition-colors',
                articleViewMode === 'list'
                  ? 'neo-sm text-accent'
                  : 'text-accent-muted hover:text-accent',
              )}
            >
              <ListViewIcon />
            </button>
          </div>

          <button
            type="button"
            aria-label="Refresh feed"
            tabIndex={0}
            onClick={handleRefreshFeed}
            disabled={isRefetching}
            className="neo-sm neo-press neo-focus ml-2 inline-flex h-10 shrink-0 items-center rounded-xl px-3 text-sm font-medium text-accent disabled:opacity-50 sm:ml-3"
          >
            <span className="sm:hidden">{isRefetching ? '...' : 'Refresh'}</span>
            <span className="hidden sm:inline">{isRefetching ? 'Refreshing...' : 'Refresh feed'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
