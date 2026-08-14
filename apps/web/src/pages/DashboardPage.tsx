import { useRef } from 'react'
import { FeedMode } from '@gathr/shared'
import { ArticleFeed } from '../components/articles/ArticleFeed'
import { FeedToolbar } from '../components/articles/FeedToolbar'
import { PeopleSearchResults } from '../components/people/PeopleSearchResults'
import { DailyDigestSection } from '../components/feed/DailyDigestSection'
import { getCategoryLabel, useCategories } from '../hooks/useCategories'
import { useSources } from '../hooks/useSources'
import { useUiStore } from '../stores/uiStore'

export const DashboardPage = () => {
  const scrollRef = useRef<HTMLDivElement>(null)
  const { data: categories = [] } = useCategories()
  const { data: sources = [] } = useSources()
  const selectedCategory = useUiStore((state) => state.selectedCategory)
  const selectedBookmarkCategory = useUiStore((state) => state.selectedBookmarkCategory)
  const selectedFavoriteCategory = useUiStore((state) => state.selectedFavoriteCategory)
  const selectedSourceId = useUiStore((state) => state.selectedSourceId)
  const showSavedOnly = useUiStore((state) => state.showSavedOnly)
  const showFavoritesOnly = useUiStore((state) => state.showFavoritesOnly)
  const feedMode = useUiStore((state) => state.feedMode)
  const searchQuery = useUiStore((state) => state.searchQuery)

  const selectedSource =
    selectedSourceId !== 'ALL'
      ? sources.find((source) => source.id === selectedSourceId)
      : undefined

  const feedModeTitle =
    feedMode === FeedMode.FOR_YOU
      ? 'For You'
      : feedMode === FeedMode.UNREAD
        ? 'Unread'
        : 'Following'

  const title = showSavedOnly
    ? selectedBookmarkCategory === 'ALL'
      ? 'Bookmarks'
      : getCategoryLabel(categories, selectedBookmarkCategory)
    : showFavoritesOnly
      ? selectedFavoriteCategory === 'ALL'
        ? 'Favourites'
        : getCategoryLabel(categories, selectedFavoriteCategory)
      : selectedCategory === 'ALL'
        ? feedModeTitle
        : selectedCategory.replace('_', ' ')

  const feedModeSubtitle =
    feedMode === FeedMode.FOR_YOU
      ? 'Ranked by interests and what you actually read'
      : feedMode === FeedMode.UNREAD
        ? 'Articles you have not finished yet'
        : 'Newest from your sources'

  const baseSubtitle = showSavedOnly
    ? selectedBookmarkCategory === 'ALL'
      ? 'Save any link to read later'
      : `Saved articles in ${getCategoryLabel(categories, selectedBookmarkCategory)}`
    : showFavoritesOnly
      ? selectedFavoriteCategory === 'ALL'
        ? 'Articles you have starred for quick access'
        : `Favourited articles in ${getCategoryLabel(categories, selectedFavoriteCategory)}`
      : selectedCategory === 'ALL'
        ? feedModeSubtitle
        : null

  const subtitle = selectedSource
    ? baseSubtitle
      ? `${baseSubtitle} · ${selectedSource.name}`
      : selectedSource.name
    : baseSubtitle

  return (
    <div className="flex h-full flex-col overflow-hidden px-4 sm:px-6">
      <header className="flex shrink-0 flex-col gap-3 border-border py-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-accent sm:text-2xl">{title}</h2>
          {subtitle && (
            <p className="mt-1 text-sm text-accent-muted">{subtitle}</p>
          )}
        </div>
      </header>

      <FeedToolbar />

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto py-4">
        {!showSavedOnly && !showFavoritesOnly && !searchQuery && <DailyDigestSection />}
        <PeopleSearchResults query={searchQuery} />
        <ArticleFeed scrollRootRef={scrollRef} />
      </div>
    </div>
  )
}
