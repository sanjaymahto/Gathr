import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import { MobileHeader } from './MobileHeader'
import { SaveBookmarkModal } from '../bookmarks/SaveBookmarkModal'
import { useUiStore } from '../../stores/uiStore'

type AppShellProps = {
  children: ReactNode
}

export const AppShell = ({ children }: AppShellProps) => {
  const isMobileSidebarOpen = useUiStore((state) => state.isMobileSidebarOpen)
  const closeMobileSidebar = useUiStore((state) => state.closeMobileSidebar)

  useEffect(() => {
    if (!isMobileSidebarOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isMobileSidebarOpen])

  const handleBackdropClick = () => {
    closeMobileSidebar()
  }

  const handleBackdropKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      closeMobileSidebar()
    }
  }

  return (
    <div className="h-screen overflow-hidden bg-surface lg:pl-64">
      {isMobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          tabIndex={0}
          onClick={handleBackdropClick}
          onKeyDown={handleBackdropKeyDown}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <Sidebar />
      <div className="flex h-screen flex-col overflow-hidden">
        <MobileHeader />
        <main className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</main>
      </div>
      <SaveBookmarkModal />
    </div>
  )
}
