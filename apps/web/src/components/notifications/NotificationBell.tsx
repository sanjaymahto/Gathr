import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import type { NotificationItem } from '@gathr/shared'
import { NotificationType } from '@gathr/shared'
import { Avatar } from '../profile/Avatar'
import {
  useClearAllNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationList,
  useUnreadNotificationCount,
} from '../../hooks/useNotifications'
import { cn, formatRelativeTime } from '../../lib/utils'

const PANEL_WIDTH_PX = 352
const PANEL_GAP_PX = 8
const VIEWPORT_PADDING_PX = 12

const BellIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.8}
    className={className}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
    />
  </svg>
)

const notificationHref = (item: NotificationItem): string | null => {
  if (item.type === NotificationType.NEW_FOLLOWER) {
    return item.actor?.username ? `/u/${item.actor.username}` : null
  }

  if (item.type === NotificationType.NEW_FEED_ARTICLES) {
    return item.article?.id ? `/articles/${item.article.id}` : '/'
  }

  const username = item.article?.authorUsername ?? item.actor?.username
  if (item.article?.id && username) {
    return `/u/${username}/articles/${item.article.id}`
  }

  return null
}

type PanelCoords = {
  top: number
  left: number
  width: number
}

const computePanelCoords = (trigger: DOMRect, align: 'left' | 'right'): PanelCoords => {
  const width = Math.min(PANEL_WIDTH_PX, window.innerWidth - VIEWPORT_PADDING_PX * 2)
  let left =
    align === 'right' ? trigger.right - width : trigger.left

  left = Math.max(
    VIEWPORT_PADDING_PX,
    Math.min(left, window.innerWidth - width - VIEWPORT_PADDING_PX),
  )

  return {
    top: trigger.bottom + PANEL_GAP_PX,
    left,
    width,
  }
}

type NotificationBellProps = {
  /** Preferred horizontal alignment relative to the trigger. */
  align?: 'left' | 'right'
  className?: string
  onNavigate?: () => void
}

export const NotificationBell = ({
  align = 'right',
  className,
  onNavigate,
}: NotificationBellProps) => {
  const panelId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<PanelCoords | null>(null)
  const navigate = useNavigate()

  const { data: unreadCount = 0 } = useUnreadNotificationCount()
  const { data: list, isLoading, isFetching } = useNotificationList(open)
  const markRead = useMarkNotificationRead()
  const markAllRead = useMarkAllNotificationsRead()
  const clearAll = useClearAllNotifications()

  const updateCoords = () => {
    const trigger = triggerRef.current
    if (!trigger) return
    setCoords(computePanelCoords(trigger.getBoundingClientRect(), align))
  }

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null)
      return
    }
    updateCoords()
  }, [open, align])

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (triggerRef.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      setOpen(false)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    const handleReposition = () => {
      updateCoords()
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleReposition)
    window.addEventListener('scroll', handleReposition, true)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleReposition)
      window.removeEventListener('scroll', handleReposition, true)
    }
  }, [open, align])

  const handleToggle = () => {
    setOpen((current) => !current)
  }

  const handleItemClick = (item: NotificationItem) => {
    if (!item.readAt) {
      markRead.mutate(item.id)
    }

    const href = notificationHref(item)
    setOpen(false)
    onNavigate?.()

    if (href) {
      navigate(href)
    }
  }

  const items = list?.items ?? []
  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount)

  const handleMarkAll = () => {
    if (unreadCount === 0 || markAllRead.isPending) return
    markAllRead.mutate()
  }

  const handleClearAll = () => {
    if (items.length === 0 || clearAll.isPending) return
    clearAll.mutate()
  }

  return (
    <div className={cn('relative', className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : 'Notifications'
        }
        aria-expanded={open}
        aria-controls={panelId}
        tabIndex={0}
        onClick={handleToggle}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg text-accent transition-colors hover:bg-surface-muted"
      >
        <BellIcon className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-none text-on-accent">
            {badgeLabel}
          </span>
        )}
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label="Notifications"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
            }}
            className="z-[60] overflow-hidden rounded-xl border border-border bg-surface-card shadow-lg"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5">
              <p className="text-sm font-semibold text-accent">Notifications</p>
              <div className="flex shrink-0 items-center gap-3">
                <button
                  type="button"
                  aria-label="Mark all notifications as read"
                  tabIndex={0}
                  disabled={unreadCount === 0 || markAllRead.isPending}
                  onClick={handleMarkAll}
                  className="text-xs font-medium text-accent-muted transition-colors hover:text-accent disabled:cursor-default disabled:opacity-40"
                >
                  Mark all read
                </button>
                <button
                  type="button"
                  aria-label="Clear all notifications"
                  tabIndex={0}
                  disabled={items.length === 0 || clearAll.isPending}
                  onClick={handleClearAll}
                  className="text-xs font-medium text-accent-muted transition-colors hover:text-accent disabled:cursor-default disabled:opacity-40"
                >
                  Clear all
                </button>
              </div>
            </div>

            <div className="max-h-80 overflow-y-auto">
              {isLoading || (isFetching && items.length === 0) ? (
                <p className="px-3 py-6 text-center text-sm text-accent-muted">Loading…</p>
              ) : items.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-accent-muted">
                  No notifications yet
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {items.map((item) => {
                    const actorName =
                      item.actor?.name?.trim() ||
                      item.actor?.username ||
                      (item.type === NotificationType.NEW_FEED_ARTICLES
                        ? 'Feed'
                        : 'Someone')

                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          aria-label={item.message}
                          tabIndex={0}
                          onClick={() => handleItemClick(item)}
                          className={cn(
                            'flex w-full items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-surface-muted',
                            !item.readAt && 'bg-surface-muted/50',
                          )}
                        >
                          <Avatar
                            name={actorName}
                            avatarUrl={item.actor?.avatarUrl}
                            size="sm"
                            className="mt-0.5 shrink-0"
                          />
                          <span className="min-w-0 flex-1">
                            <span
                              className={cn(
                                'block text-sm text-accent',
                                !item.readAt && 'font-medium',
                              )}
                            >
                              {item.message}
                            </span>
                            <span className="mt-1 block text-xs text-accent-muted">
                              {formatRelativeTime(item.createdAt)}
                            </span>
                          </span>
                          {!item.readAt && (
                            <span
                              className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
