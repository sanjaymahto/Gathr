import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { GathrLogo } from '../brand/GathrLogo'
import { Avatar } from '../profile/Avatar'
import { NotificationBell } from '../notifications/NotificationBell'
import { ThemeToggle } from './ThemeToggle'
import { buildFilterCategories, useCategories } from '../../hooks/useCategories'
import { PeopleResultRow } from '../people/PeopleResultRow'
import { useFollowingUsers } from '../../hooks/useFollow'
import { useSuggestedWriters } from '../../hooks/usePeople'
import { useMySpaceArticles } from '../../hooks/useMySpace'
import { useAuthStore } from '../../stores/authStore'
import { useUiStore } from '../../stores/uiStore'
import { cn } from '../../lib/utils'

const BOOKMARKS_EXPANDED_KEY = 'gathr-bookmarks-expanded'
const FAVOURITES_EXPANDED_KEY = 'gathr-favourites-expanded'
const MY_SPACE_EXPANDED_KEY = 'gathr-myspace-expanded'
const FOLLOWING_EXPANDED_KEY = 'gathr-following-expanded'
const SUGGESTED_EXPANDED_KEY = 'gathr-suggested-expanded'

const ChevronIcon = ({ expanded }: { expanded: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    fill="currentColor"
    className={cn('h-4 w-4 transition-transform', expanded ? 'rotate-180' : 'rotate-0')}
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
      clipRule="evenodd"
    />
  </svg>
)

export const Sidebar = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const { data: categories = [] } = useCategories()
  const { data: mySpaceArticles = [] } = useMySpaceArticles()
  const { data: followingUsers = [] } = useFollowingUsers()
  const { data: suggestedWriters } = useSuggestedWriters()
  const suggestedPeople = suggestedWriters?.people ?? []
  const filterCategories = buildFilterCategories(categories)
  const selectedCategory = useUiStore((state) => state.selectedCategory)
  const selectedBookmarkCategory = useUiStore((state) => state.selectedBookmarkCategory)
  const selectedFavoriteCategory = useUiStore((state) => state.selectedFavoriteCategory)
  const showSavedOnly = useUiStore((state) => state.showSavedOnly)
  const showFavoritesOnly = useUiStore((state) => state.showFavoritesOnly)
  const setSelectedCategory = useUiStore((state) => state.setSelectedCategory)
  const setSelectedBookmarkCategory = useUiStore((state) => state.setSelectedBookmarkCategory)
  const setSelectedFavoriteCategory = useUiStore((state) => state.setSelectedFavoriteCategory)
  const setShowSavedOnly = useUiStore((state) => state.setShowSavedOnly)
  const setShowFavoritesOnly = useUiStore((state) => state.setShowFavoritesOnly)
  const openSaveBookmark = useUiStore((state) => state.openSaveBookmark)
  const closeMobileSidebar = useUiStore((state) => state.closeMobileSidebar)
  const isMobileSidebarOpen = useUiStore((state) => state.isMobileSidebarOpen)

  const [bookmarksExpanded, setBookmarksExpanded] = useState(true)
  const [favouritesExpanded, setFavouritesExpanded] = useState(true)
  const [mySpaceExpanded, setMySpaceExpanded] = useState(true)
  const [followingExpanded, setFollowingExpanded] = useState(true)
  const [suggestedExpanded, setSuggestedExpanded] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem(BOOKMARKS_EXPANDED_KEY)
    if (stored === 'true' || stored === 'false') {
      setBookmarksExpanded(stored === 'true')
    }
  }, [])

  useEffect(() => {
    const stored = localStorage.getItem(FAVOURITES_EXPANDED_KEY)
    if (stored === 'true' || stored === 'false') {
      setFavouritesExpanded(stored === 'true')
    }
  }, [])

  useEffect(() => {
    const stored = localStorage.getItem(MY_SPACE_EXPANDED_KEY)
    if (stored === 'true' || stored === 'false') {
      setMySpaceExpanded(stored === 'true')
    }
  }, [])

  useEffect(() => {
    const stored = localStorage.getItem(FOLLOWING_EXPANDED_KEY)
    if (stored === 'true' || stored === 'false') {
      setFollowingExpanded(stored === 'true')
    }
  }, [])

  useEffect(() => {
    const stored = localStorage.getItem(SUGGESTED_EXPANDED_KEY)
    if (stored === 'true' || stored === 'false') {
      setSuggestedExpanded(stored === 'true')
    }
  }, [])

  useEffect(() => {
    if (showSavedOnly) {
      setBookmarksExpanded(true)
    }
  }, [showSavedOnly])

  useEffect(() => {
    if (showFavoritesOnly) {
      setFavouritesExpanded(true)
    }
  }, [showFavoritesOnly])

  useEffect(() => {
    closeMobileSidebar()
  }, [location.pathname, closeMobileSidebar])

  const handleToggleBookmarks = () => {
    setBookmarksExpanded((current) => {
      const next = !current
      localStorage.setItem(BOOKMARKS_EXPANDED_KEY, String(next))
      return next
    })
  }

  const handleToggleFavourites = () => {
    setFavouritesExpanded((current) => {
      const next = !current
      localStorage.setItem(FAVOURITES_EXPANDED_KEY, String(next))
      return next
    })
  }

  const handleToggleMySpace = () => {
    setMySpaceExpanded((current) => {
      const next = !current
      localStorage.setItem(MY_SPACE_EXPANDED_KEY, String(next))
      return next
    })
  }

  const handleToggleFollowing = () => {
    setFollowingExpanded((current) => {
      const next = !current
      localStorage.setItem(FOLLOWING_EXPANDED_KEY, String(next))
      return next
    })
  }

  const handleToggleSuggested = () => {
    setSuggestedExpanded((current) => {
      const next = !current
      localStorage.setItem(SUGGESTED_EXPANDED_KEY, String(next))
      return next
    })
  }

  const handleCategoryClick = (value: typeof selectedCategory) => {
    setSelectedCategory(value)
    closeMobileSidebar()
    if (location.pathname !== '/') {
      navigate('/')
    }
  }

  const handleFeedClick = () => {
    setShowSavedOnly(false)
    setShowFavoritesOnly(false)
    closeMobileSidebar()
  }

  const handleAllBookmarksClick = () => {
    setSelectedBookmarkCategory('ALL')
    closeMobileSidebar()
    if (location.pathname !== '/') {
      navigate('/')
    }
  }

  const handleBookmarkCategoryClick = (slug: string) => {
    setSelectedBookmarkCategory(slug)
    closeMobileSidebar()
    if (location.pathname !== '/') {
      navigate('/')
    }
  }

  const handleAllFavouritesClick = () => {
    setSelectedFavoriteCategory('ALL')
    closeMobileSidebar()
    if (location.pathname !== '/') {
      navigate('/')
    }
  }

  const handleFavoriteCategoryClick = (slug: string) => {
    setSelectedFavoriteCategory(slug)
    closeMobileSidebar()
    if (location.pathname !== '/') {
      navigate('/')
    }
  }

  const handleKeyDown = (
    event: React.KeyboardEvent,
    action: () => void,
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      action()
    }
  }

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'rounded-xl px-3 py-2 text-left text-sm transition-shadow',
      isActive
        ? 'neo-selected'
        : 'text-accent-muted hover:text-accent',
    )

  const bookmarkCategories = categories.filter((category) => category.savedCount > 0)
  const totalSaved = categories.reduce((sum, category) => sum + category.savedCount, 0)
  const favoriteCategories = categories.filter((category) => category.favoriteCount > 0)
  const totalFavorites = categories.reduce((sum, category) => sum + category.favoriteCount, 0)
  const isFeedContext =
    location.pathname === '/' || location.pathname.startsWith('/articles/')

  const sidebarItemClass = (isActive: boolean, indented = false) =>
    cn(
      'w-full rounded-xl py-2 text-left text-sm transition-shadow',
      indented ? 'pl-8 pr-3' : 'px-3',
      isActive
        ? 'neo-selected'
        : 'text-accent-muted hover:text-accent',
    )

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex h-screen w-72 max-w-[85vw] flex-col overflow-hidden border-r border-border bg-surface-card transition-transform duration-300 ease-in-out lg:w-64 lg:max-w-none lg:translate-x-0',
        isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      )}
    >
      <div className="shrink-0 p-4 pb-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <GathrLogo className="h-9 w-9 shrink-0" />
            <p className="text-xl font-semibold text-accent">Gathr</p>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <div className="hidden lg:block">
              <ThemeToggle />
            </div>
            <NotificationBell
              align="left"
              className="hidden lg:block"
              onNavigate={closeMobileSidebar}
            />
            <button
              type="button"
              aria-label="Close navigation menu"
              tabIndex={0}
              onClick={closeMobileSidebar}
              className="rounded-lg px-2 py-1 text-accent-muted hover:bg-surface-muted lg:hidden"
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      <nav className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-4" aria-label="Main">
        <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-accent-muted">
          Navigation
        </p>
        <NavLink
          to="/"
          end
          aria-label="Go to feed"
          className={() => navLinkClass({ isActive: isFeedContext })}
          onClick={handleFeedClick}
        >
          Feed
        </NavLink>
        <NavLink
          to="/sources"
          aria-label="Manage sources"
          className={navLinkClass}
          onClick={closeMobileSidebar}
        >
          Sources
        </NavLink>
        <NavLink
          to="/profile"
          aria-label="Open profile settings"
          className={navLinkClass}
          onClick={closeMobileSidebar}
        >
          Profile
        </NavLink>

        <div className="mt-4">
          <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wider text-accent-muted">
            Categories
          </p>
          <div className="flex flex-col gap-1">
            {filterCategories.map((category) => {
              const isActive =
                isFeedContext &&
                !showSavedOnly &&
                !showFavoritesOnly &&
                selectedCategory === category.value

              return (
                <button
                  key={category.value}
                  type="button"
                  aria-label={`Filter by ${category.label}`}
                  aria-current={isActive ? 'page' : undefined}
                  tabIndex={0}
                  onClick={() => handleCategoryClick(category.value)}
                  onKeyDown={(event) => handleKeyDown(event, () => handleCategoryClick(category.value))}
                  className={sidebarItemClass(isActive)}
                >
                  {category.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-4">
          <button
            type="button"
            aria-label={bookmarksExpanded ? 'Collapse bookmarks' : 'Expand bookmarks'}
            aria-expanded={bookmarksExpanded}
            tabIndex={0}
            onClick={handleToggleBookmarks}
            onKeyDown={(event) => handleKeyDown(event, handleToggleBookmarks)}
            className="mb-1 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent-muted transition-colors hover:bg-surface-muted hover:text-accent"
          >
            <span>Bookmarks</span>
            <ChevronIcon expanded={bookmarksExpanded} />
          </button>

          {bookmarksExpanded && (
            <div className="flex flex-col gap-1">
              <button
                type="button"
                aria-label="Show all bookmarks"
                aria-current={
                  isFeedContext &&
                  showSavedOnly &&
                  selectedBookmarkCategory === 'ALL'
                    ? 'page'
                    : undefined
                }
                tabIndex={0}
                onClick={handleAllBookmarksClick}
                onKeyDown={(event) => handleKeyDown(event, handleAllBookmarksClick)}
                className={sidebarItemClass(
                  isFeedContext &&
                    showSavedOnly &&
                    selectedBookmarkCategory === 'ALL',
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span>All Saved</span>
                  <span className="text-xs opacity-70">{totalSaved}</span>
                </span>
              </button>

              {bookmarkCategories.map((category) => {
                const isActive =
                  isFeedContext &&
                  showSavedOnly &&
                  selectedBookmarkCategory === category.slug

                return (
                  <button
                    key={category.id}
                    type="button"
                    aria-label={`Show ${category.label} bookmarks`}
                    aria-current={isActive ? 'page' : undefined}
                    tabIndex={0}
                    onClick={() => handleBookmarkCategoryClick(category.slug)}
                    onKeyDown={(event) =>
                      handleKeyDown(event, () => handleBookmarkCategoryClick(category.slug))
                    }
                    className={sidebarItemClass(isActive, true)}
                  >
                    <span className="flex min-w-0 items-center justify-between gap-2">
                      <span className="min-w-0 truncate">{category.label}</span>
                      <span className="shrink-0 text-xs opacity-70">{category.savedCount}</span>
                    </span>
                  </button>
                )
              })}

              {totalSaved === 0 && (
                <p className="px-3 py-2 text-xs text-accent-muted">
                  Save articles from the feed to organize them here.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-4">
          <button
            type="button"
            aria-label={favouritesExpanded ? 'Collapse favourites' : 'Expand favourites'}
            aria-expanded={favouritesExpanded}
            tabIndex={0}
            onClick={handleToggleFavourites}
            onKeyDown={(event) => handleKeyDown(event, handleToggleFavourites)}
            className="mb-1 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent-muted transition-colors hover:bg-surface-muted hover:text-accent"
          >
            <span>Favourites</span>
            <ChevronIcon expanded={favouritesExpanded} />
          </button>

          {favouritesExpanded && (
            <div className="flex flex-col gap-1">
              <button
                type="button"
                aria-label="Show all favourites"
                aria-current={
                  isFeedContext &&
                  showFavoritesOnly &&
                  selectedFavoriteCategory === 'ALL'
                    ? 'page'
                    : undefined
                }
                tabIndex={0}
                onClick={handleAllFavouritesClick}
                onKeyDown={(event) => handleKeyDown(event, handleAllFavouritesClick)}
                className={sidebarItemClass(
                  isFeedContext &&
                    showFavoritesOnly &&
                    selectedFavoriteCategory === 'ALL',
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span>All Favourites</span>
                  <span className="text-xs opacity-70">{totalFavorites}</span>
                </span>
              </button>

              {favoriteCategories.map((category) => {
                const isActive =
                  isFeedContext &&
                  showFavoritesOnly &&
                  selectedFavoriteCategory === category.slug

                return (
                  <button
                    key={`favorite-${category.id}`}
                    type="button"
                    aria-label={`Show ${category.label} favourites`}
                    aria-current={isActive ? 'page' : undefined}
                    tabIndex={0}
                    onClick={() => handleFavoriteCategoryClick(category.slug)}
                    onKeyDown={(event) =>
                      handleKeyDown(event, () => handleFavoriteCategoryClick(category.slug))
                    }
                    className={sidebarItemClass(isActive, true)}
                  >
                    <span className="flex min-w-0 items-center justify-between gap-2">
                      <span className="min-w-0 truncate">{category.label}</span>
                      <span className="shrink-0 text-xs opacity-70">{category.favoriteCount}</span>
                    </span>
                  </button>
                )
              })}

              {totalFavorites === 0 && (
                <p className="px-3 py-2 text-xs text-accent-muted">
                  Star articles from the feed to find them quickly here.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-4">
          <button
            type="button"
            aria-label={mySpaceExpanded ? 'Collapse My Space' : 'Expand My Space'}
            aria-expanded={mySpaceExpanded}
            tabIndex={0}
            onClick={handleToggleMySpace}
            onKeyDown={(event) => handleKeyDown(event, handleToggleMySpace)}
            className="mb-1 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent-muted transition-colors hover:bg-surface-muted hover:text-accent"
          >
            <span>My Space</span>
            <ChevronIcon expanded={mySpaceExpanded} />
          </button>

          {mySpaceExpanded && (
            <div className="flex flex-col gap-1">
              <NavLink
                to="/my-space"
                end
                aria-label="Open My Space"
                onClick={closeMobileSidebar}
                className={({ isActive }) => sidebarItemClass(isActive)}
              >
                <span className="flex items-center justify-between gap-2">
                  <span>All articles</span>
                  <span className="text-xs opacity-70">{mySpaceArticles.length}</span>
                </span>
              </NavLink>

              {mySpaceArticles.slice(0, 8).map((article) => {
                const isActive = location.pathname === `/my-space/${article.id}`

                return (
                  <NavLink
                    key={article.id}
                    to={`/my-space/${article.id}`}
                    aria-label={`Open ${article.title}`}
                    onClick={closeMobileSidebar}
                    className={() => sidebarItemClass(isActive, true)}
                  >
                    <span className="block min-w-0 truncate">{article.title}</span>
                  </NavLink>
                )
              })}

              {mySpaceArticles.length === 0 && (
                <p className="px-3 py-2 text-xs text-accent-muted">
                  Write your own articles here with the markdown editor.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-4">
          <button
            type="button"
            aria-label={followingExpanded ? 'Collapse following' : 'Expand following'}
            aria-expanded={followingExpanded}
            tabIndex={0}
            onClick={handleToggleFollowing}
            onKeyDown={(event) => handleKeyDown(event, handleToggleFollowing)}
            className="mb-1 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent-muted transition-colors hover:bg-surface-muted hover:text-accent"
          >
            <span>Following</span>
            <ChevronIcon expanded={followingExpanded} />
          </button>

          {followingExpanded && (
            <div className="flex flex-col gap-1">
              {followingUsers.slice(0, 12).map((followed) => {
                const displayName = followed.name || followed.username
                const isActive = location.pathname === `/u/${followed.username}`

                return (
                  <NavLink
                    key={followed.username}
                    to={`/u/${followed.username}`}
                    aria-label={`Open ${displayName}'s profile`}
                    onClick={closeMobileSidebar}
                    className={() =>
                      cn(
                        'flex w-full items-center gap-2.5 rounded-xl py-2 pl-3 pr-3 text-left text-sm transition-shadow',
                        isActive
                          ? 'neo-selected'
                          : 'text-accent-muted hover:text-accent',
                      )
                    }
                  >
                    <Avatar
                      name={displayName}
                      avatarUrl={followed.avatarUrl}
                      size="sm"
                      className={cn('shrink-0', isActive && 'ring-2 ring-accent/25')}
                    />
                    <span className="min-w-0 flex-1 overflow-hidden">
                      <span className="block truncate font-medium">{displayName}</span>
                      <span
                        className={cn(
                          'block truncate text-xs',
                          isActive ? 'text-accent-muted' : 'opacity-70',
                        )}
                      >
                        @{followed.username}
                      </span>
                    </span>
                  </NavLink>
                )
              })}

              {followingUsers.length === 0 && (
                <p className="px-3 py-2 text-xs text-accent-muted">
                  Follow writers from their profile to see them here.
                </p>
              )}
            </div>
          )}
        </div>

        {suggestedPeople.length > 0 && (
          <div className="mt-4">
            <button
              type="button"
              aria-label={suggestedExpanded ? 'Collapse writers for you' : 'Expand writers for you'}
              aria-expanded={suggestedExpanded}
              tabIndex={0}
              onClick={handleToggleSuggested}
              onKeyDown={(event) => handleKeyDown(event, handleToggleSuggested)}
              className="mb-1 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-accent-muted transition-colors hover:bg-surface-muted hover:text-accent"
            >
              <span>Writers for you</span>
              <ChevronIcon expanded={suggestedExpanded} />
            </button>

            {suggestedExpanded && (
              <div className="flex flex-col gap-1 px-1">
                {suggestedPeople.slice(0, 8).map((person) => (
                  <PeopleResultRow
                    key={person.username}
                    person={person}
                    compact
                    onNavigate={closeMobileSidebar}
                    className="rounded-lg px-2 hover:bg-surface-muted"
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </nav>

      <div className="shrink-0 border-t border-border bg-surface-card p-4 shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
        {user && (
          <NavLink
            to="/profile"
            aria-label="Open your profile"
            onClick={closeMobileSidebar}
            className="mb-3 flex min-w-0 items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-surface-muted"
          >
            <Avatar
              name={user.name ?? user.email}
              avatarUrl={user.avatarUrl}
              size="md"
              className="shrink-0"
            />
            <span className="min-w-0 flex-1 overflow-hidden">
              <span className="block truncate text-sm font-medium text-accent">
                {user.name ?? 'Your profile'}
              </span>
              <span className="block truncate text-xs text-accent-muted">{user.email}</span>
            </span>
          </NavLink>
        )}
        <div className="flex flex-col gap-2">
          <NavLink
            to="/my-space/new"
            aria-label="Create a new My Space article"
            onClick={closeMobileSidebar}
            className={({ isActive }) =>
              cn(
                'neo-sm neo-press neo-focus w-full rounded-xl px-3 py-2.5 text-center text-sm font-medium',
                isActive ? 'neo-selected' : 'text-accent',
              )
            }
          >
            + New Article
          </NavLink>
          <button
            type="button"
            aria-label="Save a link to bookmarks"
            tabIndex={0}
            onClick={openSaveBookmark}
            className="neo-sm neo-press neo-focus w-full rounded-xl px-3 py-2.5 text-sm font-medium text-accent"
          >
            + Save Link
          </button>
        </div>
      </div>
    </aside>
  )
}
