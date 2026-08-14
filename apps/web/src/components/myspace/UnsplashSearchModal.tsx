import { useEffect, useId, useState } from 'react'
import type { UnsplashPhoto } from '@gathr/shared'
import { ApiClientError } from '../../api/client'
import { useTrackUnsplashDownload, useUnsplashSearch } from '../../hooks/useUnsplash'
import { cn } from '../../lib/utils'

type UnsplashSearchModalProps = {
  isOpen: boolean
  initialQuery?: string
  onClose: () => void
  onSelect: (photo: UnsplashPhoto) => void
}

const useDebouncedValue = <T,>(value: T, delayMs: number): T => {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs)
    return () => window.clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}

export const UnsplashSearchModal = ({
  isOpen,
  initialQuery = '',
  onClose,
  onSelect,
}: UnsplashSearchModalProps) => {
  const titleId = useId()
  const inputId = useId()
  const [query, setQuery] = useState(initialQuery)
  const [page, setPage] = useState(1)
  const [selectingId, setSelectingId] = useState<string | null>(null)
  const debouncedQuery = useDebouncedValue(query.trim(), 350)
  const search = useUnsplashSearch(debouncedQuery, page, isOpen)
  const trackDownload = useTrackUnsplashDownload()

  useEffect(() => {
    if (!isOpen) return
    setQuery(initialQuery)
    setPage(1)
    setSelectingId(null)
  }, [isOpen, initialQuery])

  useEffect(() => {
    setPage(1)
  }, [debouncedQuery])

  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !selectingId) {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose, selectingId])

  if (!isOpen) return null

  const photos = search.data?.results ?? []
  const totalPages = search.data?.totalPages ?? 1
  const isBusy = Boolean(selectingId)

  const errorMessage = (() => {
    if (!search.isError || !(search.error instanceof ApiClientError)) return null
    if (search.error.code === 'UNSPLASH_NOT_CONFIGURED') {
      return 'Unsplash search needs an API key. Add UNSPLASH_ACCESS_KEY to your .env (free at unsplash.com/developers), then restart the API.'
    }
    return search.error.message
  })()

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && !isBusy) {
      onClose()
    }
  }

  const handleSelect = async (photo: UnsplashPhoto) => {
    if (isBusy) return
    setSelectingId(photo.id)
    try {
      await trackDownload.mutateAsync(photo.downloadLocation)
    } catch {
      // Selection still works if attribution ping fails.
    }
    onSelect(photo)
    setSelectingId(null)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={handleBackdropClick}
    >
      <div className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl bg-surface-card shadow-xl sm:max-w-3xl sm:rounded-2xl">
        <div className="border-b border-border px-4 pb-4 pt-5 sm:px-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-semibold text-accent">
                Unsplash
              </h2>
              <p className="mt-0.5 text-sm text-accent-muted">
                Search free photos for your article cover
              </p>
            </div>
            <button
              type="button"
              aria-label="Close Unsplash search"
              tabIndex={0}
              onClick={onClose}
              disabled={isBusy}
              className="shrink-0 rounded-lg px-2 py-1 text-accent-muted transition-colors hover:bg-surface-muted disabled:opacity-50"
            >
              ✕
            </button>
          </div>

          <label htmlFor={inputId} className="sr-only">
            Search Unsplash
          </label>
          <input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search photos…"
            autoFocus
            disabled={isBusy}
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2.5 text-sm text-accent outline-none focus:border-accent-muted disabled:opacity-50"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {!debouncedQuery && (
            <p className="py-10 text-center text-sm text-accent-muted">
              Try “desk”, “code”, “nature”, or your article topic.
            </p>
          )}

          {debouncedQuery && search.isLoading && (
            <p className="py-10 text-center text-sm text-accent-muted">Searching Unsplash…</p>
          )}

          {debouncedQuery && errorMessage && (
            <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger-text" role="alert">
              {errorMessage}
            </p>
          )}

          {debouncedQuery && !search.isLoading && !errorMessage && photos.length === 0 && (
            <p className="py-10 text-center text-sm text-accent-muted">
              No photos found for “{debouncedQuery}”.
            </p>
          )}

          {photos.length > 0 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3">
              {photos.map((photo) => {
                const label =
                  photo.altDescription ||
                  photo.description ||
                  `Photo by ${photo.photographer.name}`
                const isSelecting = selectingId === photo.id

                return (
                  <button
                    key={photo.id}
                    type="button"
                    aria-label={`Use photo: ${label}`}
                    tabIndex={0}
                    disabled={isBusy}
                    onClick={() => void handleSelect(photo)}
                    className={cn(
                      'group relative aspect-[4/3] overflow-hidden rounded-lg bg-surface-muted text-left outline-none ring-offset-2 focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60',
                      isSelecting && 'ring-2 ring-accent',
                    )}
                  >
                    <img
                      src={photo.thumbUrl}
                      alt={label}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-2 pt-8 text-[11px] text-white opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                      {photo.photographer.name}
                    </span>
                    {isSelecting && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-xs font-medium text-white">
                        Selecting…
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {photos.length > 0 && totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label="Previous page"
                tabIndex={0}
                disabled={page <= 1 || isBusy || search.isFetching}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-accent transition-colors hover:bg-surface-muted disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-accent-muted">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                aria-label="Next page"
                tabIndex={0}
                disabled={page >= totalPages || isBusy || search.isFetching}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-accent transition-colors hover:bg-surface-muted disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>

        <div className="border-t border-border px-4 py-3 text-center text-xs text-accent-muted sm:px-6">
          Photos from{' '}
          <a
            href="https://unsplash.com/?utm_source=gathr&utm_medium=referral"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-border underline-offset-2 hover:text-accent"
          >
            Unsplash
          </a>
        </div>
      </div>
    </div>
  )
}
