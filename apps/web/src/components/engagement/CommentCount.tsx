import { cn } from '../../lib/utils'

type CommentCountProps = {
  count: number
  className?: string
  /** Show the word "response(s)" after the number (article detail). */
  showLabel?: boolean
}

const CommentIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    className={cn('h-4 w-4 shrink-0', className)}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.078 48.078 0 005.918-.485c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z"
    />
  </svg>
)

export const CommentCount = ({ count, className, showLabel = false }: CommentCountProps) => {
  if (count <= 0) return null

  const label = count === 1 ? 'response' : 'responses'

  return (
    <span
      className={cn('inline-flex items-center gap-1.5 text-accent-muted', className)}
      aria-label={`${count} ${label}`}
      title={`${count} ${label}`}
    >
      <CommentIcon />
      <span className="tabular-nums">
        {count}
        {showLabel ? ` ${label}` : null}
      </span>
    </span>
  )
}
