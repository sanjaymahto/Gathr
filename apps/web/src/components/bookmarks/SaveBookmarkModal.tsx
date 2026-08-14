import { useEffect, useState } from 'react'
import { KnownCategorySlug } from '@gathr/shared'
import { useCategories, useCreateCategory } from '../../hooks/useCategories'
import { useBookmarkUrl } from '../../hooks/useArticles'
import { useUiStore } from '../../stores/uiStore'

export const SaveBookmarkModal = () => {
  const isOpen = useUiStore((state) => state.isSaveBookmarkOpen)
  const selectedBookmarkCategory = useUiStore((state) => state.selectedBookmarkCategory)
  const closeSaveBookmark = useUiStore((state) => state.closeSaveBookmark)
  const bookmarkMutation = useBookmarkUrl()
  const createCategoryMutation = useCreateCategory()
  const { data: categories = [] } = useCategories()

  const [url, setUrl] = useState('')
  const [category, setCategory] = useState<string>(KnownCategorySlug.GENERAL)
  const [isCreatingCategory, setIsCreatingCategory] = useState(false)
  const [newCategoryLabel, setNewCategoryLabel] = useState('')

  useEffect(() => {
    if (!isOpen) {
      setUrl('')
      setCategory(KnownCategorySlug.GENERAL)
      setIsCreatingCategory(false)
      setNewCategoryLabel('')
      bookmarkMutation.reset()
      createCategoryMutation.reset()
      return
    }

    setCategory(
      selectedBookmarkCategory !== 'ALL'
        ? selectedBookmarkCategory
        : KnownCategorySlug.GENERAL,
    )
  }, [isOpen, selectedBookmarkCategory])

  if (!isOpen) return null

  const handleCreateCategory = async () => {
    const label = newCategoryLabel.trim()
    if (label.length < 2) return

    const created = await createCategoryMutation.mutateAsync({ label })
    setCategory(created.slug)
    setNewCategoryLabel('')
    setIsCreatingCategory(false)
  }

  const handleSave = async () => {
    const trimmedUrl = url.trim()
    if (!trimmedUrl) return

    const normalizedUrl = /^https?:\/\//i.test(trimmedUrl)
      ? trimmedUrl
      : `https://${trimmedUrl}`

    await bookmarkMutation.mutateAsync({ url: normalizedUrl, category })
    closeSaveBookmark()
  }

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      closeSaveBookmark()
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && url && !bookmarkMutation.isPending) {
      event.preventDefault()
      handleSave()
    }
  }

  const handleNewCategoryKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      handleCreateCategory()
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      setIsCreatingCategory(false)
      setNewCategoryLabel('')
      createCategoryMutation.reset()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Save bookmark"
      onClick={handleBackdropClick}
    >
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-surface-card p-5 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-accent">Save to Bookmarks</h2>
            <p className="mt-1 text-sm text-accent-muted">
              Paste any article or page URL to read later
            </p>
          </div>
          <button
            type="button"
            aria-label="Close save bookmark modal"
            tabIndex={0}
            onClick={closeSaveBookmark}
            className="rounded-lg px-2 py-1 text-accent-muted hover:bg-surface-muted"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="bookmark-url" className="mb-1 block text-sm font-medium text-accent">
              Page URL
            </label>
            <input
              id="bookmark-url"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="example.com/article or https://..."
              autoFocus
              className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-accent outline-none focus:border-accent"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label htmlFor="bookmark-category" className="block text-sm font-medium text-accent">
                Category
              </label>
              {!isCreatingCategory && (
                <button
                  type="button"
                  aria-label="Create new category"
                  tabIndex={0}
                  onClick={() => {
                    setIsCreatingCategory(true)
                    createCategoryMutation.reset()
                  }}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  + New category
                </button>
              )}
            </div>

            {isCreatingCategory ? (
              <div className="space-y-2">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="bookmark-new-category"
                    type="text"
                    value={newCategoryLabel}
                    onChange={(event) => setNewCategoryLabel(event.target.value)}
                    onKeyDown={handleNewCategoryKeyDown}
                    placeholder="e.g. DevOps, Security"
                    aria-label="New category name"
                    autoFocus
                    className="flex-1 rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-accent outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    aria-label="Create category"
                    tabIndex={0}
                    onClick={handleCreateCategory}
                    disabled={
                      newCategoryLabel.trim().length < 2 || createCategoryMutation.isPending
                    }
                    className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-on-accent disabled:opacity-50"
                  >
                    {createCategoryMutation.isPending ? 'Creating...' : 'Create'}
                  </button>
                  <button
                    type="button"
                    aria-label="Cancel create category"
                    tabIndex={0}
                    onClick={() => {
                      setIsCreatingCategory(false)
                      setNewCategoryLabel('')
                      createCategoryMutation.reset()
                    }}
                    className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-accent"
                  >
                    Cancel
                  </button>
                </div>
                {createCategoryMutation.isError && (
                  <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger-text">
                    Could not create category. Try a different name.
                  </p>
                )}
              </div>
            ) : (
              <>
                <select
                  id="bookmark-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  aria-label="Bookmark category"
                  className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-accent outline-none focus:border-accent"
                >
                  {categories.map((option) => (
                    <option key={option.id} value={option.slug}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-accent-muted">
                  Choose where this bookmark appears in your sidebar.
                </p>
              </>
            )}
          </div>
        </div>

        {bookmarkMutation.isPending && (
          <p className="mt-3 text-sm text-accent-muted">Fetching page and saving bookmark...</p>
        )}

        {bookmarkMutation.isError && (
          <p className="mt-3 rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger-text">
            Could not save this link. Check the URL and try again.
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            aria-label="Cancel save bookmark"
            tabIndex={0}
            onClick={closeSaveBookmark}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-accent"
          >
            Cancel
          </button>
          <button
            type="button"
            aria-label="Save bookmark"
            tabIndex={0}
            onClick={handleSave}
            disabled={!url || bookmarkMutation.isPending || isCreatingCategory}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-on-accent disabled:opacity-50"
          >
            {bookmarkMutation.isPending ? 'Saving...' : 'Save Bookmark'}
          </button>
        </div>
      </div>
    </div>
  )
}
