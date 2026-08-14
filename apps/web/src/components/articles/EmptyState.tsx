type EmptyStateProps = {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}

export const EmptyState = ({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) => {
  return (
    <div className="neo m-3 flex flex-col items-center justify-center rounded-2xl px-8 py-16 text-center sm:m-4">
      <h2 className="text-lg font-semibold text-accent">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-accent-muted">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          aria-label={actionLabel}
          tabIndex={0}
          onClick={onAction}
          className="neo-sm neo-press neo-focus mt-6 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-on-accent"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
