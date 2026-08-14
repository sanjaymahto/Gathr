import { useEffect, useState } from 'react'
import { useSaveArticle, useUpdateBookmarkNote } from '../../hooks/useArticles'

type BookmarkNoteModalProps = {
  isOpen: boolean
  articleId: string
  articleTitle: string
  initialNote: string | null
  isSaved: boolean
  onClose: () => void
}

export const BookmarkNoteModal = ({
  isOpen,
  articleId,
  articleTitle,
  initialNote,
  isSaved,
  onClose,
}: BookmarkNoteModalProps) => {
  const noteMutation = useUpdateBookmarkNote()
  const saveMutation = useSaveArticle()
  const [note, setNote] = useState(initialNote ?? '')

  useEffect(() => {
    if (isOpen) {
      setNote(initialNote ?? '')
      noteMutation.reset()
      saveMutation.reset()
    }
  }, [isOpen, initialNote])

  if (!isOpen) return null

  const isPending = noteMutation.isPending || saveMutation.isPending

  const handleSave = async () => {
    const trimmedNote = note.trim()

    if (!isSaved) {
      await saveMutation.mutateAsync({ articleId, saved: false })
    }

    await noteMutation.mutateAsync({
      articleId,
      note: trimmedNote || null,
    })
    onClose()
  }

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && !isPending) {
      onClose()
    }
  }

  const handleBackdropKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !isPending) {
      onClose()
    }
  }

  const handleClear = () => {
    setNote('')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Reading note"
      onClick={handleBackdropClick}
      onKeyDown={handleBackdropKeyDown}
    >
      <div className="neo max-h-[90vh] w-full overflow-y-auto rounded-t-2xl p-5 sm:max-w-lg sm:rounded-2xl sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold text-accent">Reading notes</h2>
            <p className="mt-1 line-clamp-2 text-sm text-accent-muted">{articleTitle}</p>
          </div>
          <button
            type="button"
            aria-label="Close note editor"
            tabIndex={0}
            onClick={onClose}
            disabled={isPending}
            className="neo-sm neo-press neo-focus shrink-0 rounded-xl px-2.5 py-1.5 text-accent-muted disabled:opacity-50"
          >
            ✕
          </button>
        </div>

        <div>
          <label htmlFor="bookmark-note" className="mb-1 block text-sm font-medium text-accent">
            Your notes
          </label>
          <textarea
            id="bookmark-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="What stood out? Key takeaways, quotes, or why you saved this..."
            rows={8}
            autoFocus
            className="neo-inset neo-focus w-full resize-y rounded-xl px-3 py-2.5 text-sm leading-relaxed text-accent outline-none"
          />
          <p className="mt-1.5 text-xs text-accent-muted">
            Jot down takeaways from what you read. Visible in your bookmarks and favourites.
          </p>
        </div>

        {(noteMutation.isError || saveMutation.isError) && (
          <p className="mt-3 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-text">
            Could not save your note. Please try again.
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            aria-label="Clear note"
            tabIndex={0}
            onClick={handleClear}
            disabled={!note || isPending}
            className="neo-sm neo-press neo-focus rounded-xl px-3 py-2 text-sm text-accent-muted disabled:opacity-50"
          >
            Clear note
          </button>

          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <button
              type="button"
              aria-label="Cancel note editing"
              tabIndex={0}
              onClick={onClose}
              disabled={isPending}
              className="neo-sm neo-press neo-focus rounded-xl px-4 py-2 text-sm font-medium text-accent disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              aria-label="Save note"
              tabIndex={0}
              onClick={handleSave}
              disabled={isPending}
              className="neo-sm neo-press neo-focus rounded-xl bg-accent px-4 py-2 text-sm font-medium text-on-accent disabled:opacity-50"
            >
              {isPending ? 'Saving...' : 'Save note'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
