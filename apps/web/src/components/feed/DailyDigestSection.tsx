import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTodayDigest } from '../../hooks/useFeedFeatures'
import { cn } from '../../lib/utils'

const ChevronIcon = ({ expanded }: { expanded: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 20 20"
    fill="currentColor"
    className={cn('h-4 w-4 shrink-0 transition-transform', expanded ? 'rotate-180' : 'rotate-0')}
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.25a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
      clipRule="evenodd"
    />
  </svg>
)

export const DailyDigestSection = () => {
  const { data, isLoading, isError } = useTodayDigest()
  const [expanded, setExpanded] = useState(false)

  if (isLoading) {
    return (
      <section className="mx-1 mb-6 mt-1 rounded-2xl border border-border px-4 py-4 sm:mx-2">
        <p className="text-sm text-accent-muted">Loading today&apos;s digest…</p>
      </section>
    )
  }

  if (isError || !data || data.articles.length === 0) {
    return null
  }

  return (
    <section className="neo mx-1 mb-6 mt-1 rounded-2xl p-4 sm:mx-2 sm:p-5">
      <button
        type="button"
        aria-label={expanded ? "Collapse today's digest" : "Expand today's digest"}
        aria-expanded={expanded}
        tabIndex={0}
        onClick={() => setExpanded((value) => !value)}
        className="neo-focus flex w-full items-start justify-between gap-3 rounded-xl text-left"
      >
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-accent">Today&apos;s digest</h3>
          <p className="mt-1 text-xs text-accent-muted">
            Top unread picks ranked for you · {data.articles.length} stories
          </p>
        </div>
        <ChevronIcon expanded={expanded} />
      </button>

      {expanded && (
        <ol className="mt-3 space-y-3">
          {data.articles.map((article, index) => (
            <li key={article.id} className="min-w-0">
              <Link
                to={`/articles/${article.id}`}
                className="group flex gap-3 rounded-xl px-1 py-1 transition-colors hover:bg-surface-muted"
              >
                <span className="mt-0.5 w-5 shrink-0 text-xs font-semibold text-accent-muted">
                  {index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-accent group-hover:underline">
                    {article.title}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-accent-muted">
                    {article.source.name}
                    {/* Why it matters is hidden until real AI summaries land. */}
                    {article.summary?.summary ? ` · ${article.summary.summary}` : ''}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
