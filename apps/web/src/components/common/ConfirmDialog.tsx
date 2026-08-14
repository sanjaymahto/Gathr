type ConfirmDialogProps = {
  isOpen: boolean
  title: string
  description: string
  confirmLabel?: string
  isPending?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export const ConfirmDialog = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  isPending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) => {
  if (!isOpen) return null

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && !isPending) {
      onCancel()
    }
  }

  const handleBackdropKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && !isPending) {
      onCancel()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      role="presentation"
      onClick={handleBackdropClick}
      onKeyDown={handleBackdropKeyDown}
    >
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-description"
          className="w-full max-w-md rounded-t-2xl border border-border bg-surface-card p-5 shadow-xl sm:rounded-2xl sm:p-6"
        >
        <h3 id="confirm-dialog-title" className="text-lg font-semibold text-accent">
          {title}
        </h3>
        <p id="confirm-dialog-description" className="mt-2 text-sm leading-relaxed text-accent-muted">
          {description}
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            aria-label="Cancel"
            tabIndex={0}
            onClick={onCancel}
            disabled={isPending}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-accent disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            aria-label={confirmLabel}
            tabIndex={0}
            onClick={onConfirm}
            disabled={isPending}
            className="rounded-lg bg-danger-text px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {isPending ? 'Deleting...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
