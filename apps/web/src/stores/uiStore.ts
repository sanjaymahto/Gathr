import { create } from 'zustand'
import { ArticleSort, FeedMode, type ArticleCategory } from '@gathr/shared'

export type Theme = 'light' | 'dark'
export type ArticleViewMode = 'card' | 'list'

type UiState = {
  selectedCategory: ArticleCategory | 'ALL'
  selectedBookmarkCategory: ArticleCategory | 'ALL'
  selectedFavoriteCategory: ArticleCategory | 'ALL'
  selectedSourceId: string | 'ALL'
  showSavedOnly: boolean
  showFavoritesOnly: boolean
  feedMode: FeedMode
  searchQuery: string
  articleSort: ArticleSort
  articleViewMode: ArticleViewMode
  isSaveBookmarkOpen: boolean
  isMobileSidebarOpen: boolean
  theme: Theme
  setSelectedCategory: (category: ArticleCategory | 'ALL') => void
  setSelectedBookmarkCategory: (category: ArticleCategory | 'ALL') => void
  setSelectedFavoriteCategory: (category: ArticleCategory | 'ALL') => void
  setSelectedSourceId: (sourceId: string | 'ALL') => void
  setShowSavedOnly: (value: boolean) => void
  setShowFavoritesOnly: (value: boolean) => void
  setFeedMode: (mode: FeedMode) => void
  setSearchQuery: (query: string) => void
  setArticleSort: (sort: ArticleSort) => void
  setArticleViewMode: (mode: ArticleViewMode) => void
  openSaveBookmark: () => void
  closeSaveBookmark: () => void
  openMobileSidebar: () => void
  closeMobileSidebar: () => void
  toggleMobileSidebar: () => void
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  resetSessionUi: () => void
}

const THEME_STORAGE_KEY = 'gathr-theme'
const LEGACY_THEME_STORAGE_KEY = 'ai-tech-radar-theme'
const ARTICLE_VIEW_MODE_STORAGE_KEY = 'gathr-article-view-mode'

const getInitialTheme = (): Theme => {
  if (typeof window === 'undefined') return 'light'

  const stored =
    localStorage.getItem(THEME_STORAGE_KEY) ?? localStorage.getItem(LEGACY_THEME_STORAGE_KEY)
  if (stored === 'light' || stored === 'dark') return stored

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const getInitialArticleViewMode = (): ArticleViewMode => {
  if (typeof window === 'undefined') return 'card'

  const stored = localStorage.getItem(ARTICLE_VIEW_MODE_STORAGE_KEY)
  if (stored === 'card' || stored === 'list') return stored

  return 'card'
}

const applyTheme = (theme: Theme) => {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  localStorage.setItem(THEME_STORAGE_KEY, theme)
}

const sortForFeedMode = (mode: FeedMode): ArticleSort => {
  if (mode === FeedMode.FOR_YOU) return ArticleSort.IMPORTANCE
  return ArticleSort.DATE
}

const initialTheme = getInitialTheme()
applyTheme(initialTheme)

const initialArticleViewMode = getInitialArticleViewMode()

export const useUiStore = create<UiState>((set, get) => ({
  selectedCategory: 'ALL',
  selectedBookmarkCategory: 'ALL',
  selectedFavoriteCategory: 'ALL',
  selectedSourceId: 'ALL',
  showSavedOnly: false,
  showFavoritesOnly: false,
  feedMode: FeedMode.FOR_YOU,
  searchQuery: '',
  articleSort: ArticleSort.IMPORTANCE,
  articleViewMode: initialArticleViewMode,
  isSaveBookmarkOpen: false,
  isMobileSidebarOpen: false,
  theme: initialTheme,
  setSelectedCategory: (category) =>
    set({
      selectedCategory: category,
      showSavedOnly: false,
      showFavoritesOnly: false,
      searchQuery: '',
      selectedSourceId: 'ALL',
    }),
  setSelectedBookmarkCategory: (category) =>
    set({
      selectedBookmarkCategory: category,
      showSavedOnly: true,
      showFavoritesOnly: false,
      searchQuery: '',
      selectedSourceId: 'ALL',
    }),
  setSelectedFavoriteCategory: (category) =>
    set({
      selectedFavoriteCategory: category,
      showFavoritesOnly: true,
      showSavedOnly: false,
      searchQuery: '',
      selectedSourceId: 'ALL',
    }),
  setSelectedSourceId: (sourceId) => set({ selectedSourceId: sourceId }),
  setShowSavedOnly: (value) =>
    set({
      showSavedOnly: value,
      showFavoritesOnly: value ? false : get().showFavoritesOnly,
      searchQuery: '',
      selectedSourceId: 'ALL',
      articleSort: value ? ArticleSort.DATE : sortForFeedMode(get().feedMode),
    }),
  setShowFavoritesOnly: (value) =>
    set({
      showFavoritesOnly: value,
      showSavedOnly: value ? false : get().showSavedOnly,
      searchQuery: '',
      selectedSourceId: 'ALL',
      articleSort: value ? ArticleSort.DATE : sortForFeedMode(get().feedMode),
    }),
  setFeedMode: (mode) =>
    set({
      feedMode: mode,
      showSavedOnly: false,
      showFavoritesOnly: false,
      articleSort: sortForFeedMode(mode),
    }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setArticleSort: (sort) => set({ articleSort: sort }),
  setArticleViewMode: (mode) => {
    localStorage.setItem(ARTICLE_VIEW_MODE_STORAGE_KEY, mode)
    set({ articleViewMode: mode })
  },
  openSaveBookmark: () => set({ isSaveBookmarkOpen: true }),
  closeSaveBookmark: () => set({ isSaveBookmarkOpen: false }),
  openMobileSidebar: () => set({ isMobileSidebarOpen: true }),
  closeMobileSidebar: () => set({ isMobileSidebarOpen: false }),
  toggleMobileSidebar: () => set((state) => ({ isMobileSidebarOpen: !state.isMobileSidebarOpen })),
  setTheme: (theme) => {
    applyTheme(theme)
    set({ theme })
  },
  toggleTheme: () => {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark'
    applyTheme(nextTheme)
    set({ theme: nextTheme })
  },
  resetSessionUi: () =>
    set({
      selectedCategory: 'ALL',
      selectedBookmarkCategory: 'ALL',
      selectedFavoriteCategory: 'ALL',
      selectedSourceId: 'ALL',
      showSavedOnly: false,
      showFavoritesOnly: false,
      feedMode: FeedMode.FOR_YOU,
      searchQuery: '',
      articleSort: ArticleSort.IMPORTANCE,
      isSaveBookmarkOpen: false,
      isMobileSidebarOpen: false,
    }),
}))
