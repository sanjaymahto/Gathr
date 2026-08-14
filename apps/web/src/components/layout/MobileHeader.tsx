import { GathrLogo } from '../brand/GathrLogo'
import { NotificationBell } from '../notifications/NotificationBell'
import { ThemeToggle } from './ThemeToggle'
import { useUiStore } from '../../stores/uiStore'

const MenuIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    className="h-5 w-5"
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
  </svg>
)

export const MobileHeader = () => {
  const openMobileSidebar = useUiStore((state) => state.openMobileSidebar)
  const isMobileSidebarOpen = useUiStore((state) => state.isMobileSidebarOpen)

  const handleOpenMenu = () => {
    openMobileSidebar()
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openMobileSidebar()
    }
  }

  return (
    <header className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-4 py-3 lg:hidden">
      <button
        type="button"
        aria-label="Open navigation menu"
        aria-expanded={isMobileSidebarOpen}
        tabIndex={0}
        onClick={handleOpenMenu}
        onKeyDown={handleKeyDown}
        className="flex h-10 w-10 items-center justify-center rounded-lg text-accent transition-colors hover:bg-surface-muted"
      >
        <MenuIcon />
      </button>
      <GathrLogo className="h-8 w-8 shrink-0" />
      <p className="min-w-0 flex-1 truncate text-base font-semibold text-accent">Gathr</p>
      <ThemeToggle />
      <NotificationBell align="right" />
    </header>
  )
}
