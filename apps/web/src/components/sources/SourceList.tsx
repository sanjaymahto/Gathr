import { useEffect, useState } from 'react'
import type { SourceResponse } from '@gathr/shared'
import { getCategoryLabel, useCategories } from '../../hooks/useCategories'
import { cn, formatDate } from '../../lib/utils'
import {
  SOURCE_STATUS_LABELS,
  SOURCE_STATUS_STYLES,
  SOURCE_TYPE_LABELS,
  getArticleTtlLabel,
} from '../../lib/sourceLabels'

type SourceListProps = {
  sources: SourceResponse[]
  onEdit: (source: SourceResponse) => void
  onDelete: (source: SourceResponse) => void
  onDeleteMany: (sources: SourceResponse[]) => void
  onRefresh: (source: SourceResponse) => void
  onToggleMute: (source: SourceResponse) => void
  onToggleBoost: (source: SourceResponse) => void
  onReactivate: (source: SourceResponse) => void
  refreshingId: string | null
  deletingIds: string[]
  mutatingId: string | null
}

const actionBtnClass =
  'neo-sm neo-press neo-focus rounded-xl px-2.5 py-1.5 text-xs font-medium text-accent disabled:opacity-50'
const dangerBtnClass =
  'neo-sm neo-press neo-focus rounded-xl px-2.5 py-1.5 text-xs font-medium text-danger-text disabled:opacity-50'

type SourceActionsProps = {
  source: SourceResponse
  isRefreshing: boolean
  isDeleting: boolean
  isMutating: boolean
  hasBulkDelete: boolean
  onEdit: (source: SourceResponse) => void
  onDelete: (source: SourceResponse) => void
  onRefresh: (source: SourceResponse) => void
  onToggleMute: (source: SourceResponse) => void
  onToggleBoost: (source: SourceResponse) => void
  onReactivate: (source: SourceResponse) => void
  fixLabel?: string
}

const SourceActions = ({
  source,
  isRefreshing,
  isDeleting,
  isMutating,
  hasBulkDelete,
  onEdit,
  onDelete,
  onRefresh,
  onToggleMute,
  onToggleBoost,
  onReactivate,
  fixLabel = 'Fix',
}: SourceActionsProps) => (
  <div className="flex flex-col gap-2">
    <div className="flex flex-wrap gap-2">
      <a
        href={source.url}
        target="_blank"
        rel="noreferrer"
        aria-label={`Visit ${source.name}`}
        className={actionBtnClass}
      >
        Visit site
      </a>
      <button
        type="button"
        aria-label={`Edit ${source.name}`}
        tabIndex={0}
        onClick={() => onEdit(source)}
        className={actionBtnClass}
      >
        Edit
      </button>
      <button
        type="button"
        aria-label={`Refresh ${source.name}`}
        tabIndex={0}
        onClick={() => onRefresh(source)}
        disabled={source.status !== 'ACTIVE' || isRefreshing || isDeleting}
        className={actionBtnClass}
      >
        {isRefreshing ? 'Refreshing...' : 'Refresh'}
      </button>
      <button
        type="button"
        aria-label={`Delete ${source.name}`}
        tabIndex={0}
        onClick={() => onDelete(source)}
        disabled={isDeleting || isRefreshing || hasBulkDelete}
        className={dangerBtnClass}
      >
        {isDeleting ? 'Deleting...' : 'Delete'}
      </button>
    </div>
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        aria-label={source.boost > 0 ? `Unboost ${source.name}` : `Boost ${source.name}`}
        tabIndex={0}
        onClick={() => onToggleBoost(source)}
        disabled={isMutating || isDeleting}
        className={actionBtnClass}
      >
        {source.boost > 0 ? 'Unboost' : 'Boost'}
      </button>
      <button
        type="button"
        aria-label={source.isMuted ? `Unmute ${source.name}` : `Mute ${source.name}`}
        tabIndex={0}
        onClick={() => onToggleMute(source)}
        disabled={isMutating || isDeleting}
        className={actionBtnClass}
      >
        {source.isMuted ? 'Unmute' : 'Mute'}
      </button>
      {(source.status === 'ERROR' || source.status === 'PAUSED') && (
        <button
          type="button"
          aria-label={`Reactivate ${source.name}`}
          tabIndex={0}
          onClick={() => onReactivate(source)}
          disabled={isMutating || isDeleting}
          className={actionBtnClass}
        >
          {fixLabel}
        </button>
      )}
    </div>
  </div>
)

export const SourceList = ({
  sources,
  onEdit,
  onDelete,
  onDeleteMany,
  onRefresh,
  onToggleMute,
  onToggleBoost,
  onReactivate,
  refreshingId,
  deletingIds,
  mutatingId,
}: SourceListProps) => {
  const { data: categories = [] } = useCategories()
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const deletingIdSet = new Set(deletingIds)
  const isBulkDeleting = deletingIds.length > 1

  useEffect(() => {
    const availableIds = new Set(sources.map((source) => source.id))
    setSelectedIds((prev) => {
      const next = new Set([...prev].filter((id) => availableIds.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [sources])

  if (sources.length === 0) {
    return (
      <div className="neo-inset rounded-2xl px-6 py-12 text-center">
        <p className="text-lg font-medium text-accent">No sources configured yet</p>
        <p className="mt-2 text-sm text-accent-muted">
          Add RSS feeds, blogs, Hacker News, arXiv, and more to populate your feed.
        </p>
      </div>
    )
  }

  const allSelected = sources.length > 0 && selectedIds.size === sources.length
  const someSelected = selectedIds.size > 0 && !allSelected
  const selectedSources = sources.filter((source) => selectedIds.has(source.id))

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const toggleSelectAll = () => {
    setSelectedIds(allSelected ? new Set() : new Set(sources.map((source) => source.id)))
  }

  const handleDeleteSelected = () => {
    if (selectedSources.length === 0) return
    onDeleteMany(selectedSources)
  }

  return (
    <>
      {selectedIds.size > 0 && (
        <div className="neo m-3 mb-4 flex flex-wrap items-center justify-between gap-3 overflow-visible rounded-2xl px-4 py-3 sm:m-4 sm:mb-4">
          <p className="text-sm text-accent">
            {selectedIds.size} source{selectedIds.size === 1 ? '' : 's'} selected
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-label="Clear selection"
              tabIndex={0}
              onClick={() => setSelectedIds(new Set())}
              disabled={isBulkDeleting}
              className={actionBtnClass}
            >
              Clear
            </button>
            <button
              type="button"
              aria-label={`Delete ${selectedIds.size} selected sources`}
              tabIndex={0}
              onClick={handleDeleteSelected}
              disabled={deletingIds.length > 0}
              className={dangerBtnClass}
            >
              {isBulkDeleting ? 'Deleting...' : `Delete selected (${selectedIds.size})`}
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3 lg:hidden">
        <label className="flex items-center gap-2 px-1 text-sm text-accent-muted">
          <input
            type="checkbox"
            checked={allSelected}
            ref={(input) => {
              if (input) input.indeterminate = someSelected
            }}
            onChange={toggleSelectAll}
            disabled={deletingIds.length > 0}
            className="h-4 w-4 rounded border-border"
            aria-label="Select all sources"
          />
          Select all
        </label>

        {sources.map((source) => {
          const isRefreshing = refreshingId === source.id
          const isDeleting = deletingIdSet.has(source.id)
          const isMutating = mutatingId === source.id
          const isSelected = selectedIds.has(source.id)

          return (
            <article
              key={source.id}
              className={cn(
                'neo-sm rounded-2xl p-4',
                isSelected && 'neo-selected',
                source.isMuted && 'opacity-70',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => toggleSelected(source.id)}
                    disabled={deletingIds.length > 0}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-border"
                    aria-label={`Select ${source.name}`}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-accent" title={source.name}>
                      {source.name}
                      {source.boost > 0 ? ' · Boosted' : ''}
                      {source.isMuted ? ' · Muted' : ''}
                    </p>
                    <p className="mt-0.5 text-xs text-accent-muted">
                      {SOURCE_TYPE_LABELS[source.type]}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    'inline-flex shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium',
                    SOURCE_STATUS_STYLES[source.status],
                  )}
                >
                  {SOURCE_STATUS_LABELS[source.status]}
                </span>
              </div>

              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 block truncate text-xs text-accent-muted hover:text-accent hover:underline"
                title={source.url}
              >
                {source.url}
              </a>

              {source.lastError && (
                <p className="mt-2 text-xs text-danger-text" role="alert">
                  {source.lastError}
                </p>
              )}

              <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-accent-muted">Category</dt>
                  <dd className="mt-0.5 font-medium text-accent">
                    {getCategoryLabel(categories, source.category)}
                  </dd>
                </div>
                <div>
                  <dt className="text-accent-muted">Articles</dt>
                  <dd className="mt-0.5 font-medium text-accent">{source.articleCount}</dd>
                </div>
                <div>
                  <dt className="text-accent-muted">Retention</dt>
                  <dd className="mt-0.5 font-medium text-accent">
                    {getArticleTtlLabel(source.articleTtlDays)}
                  </dd>
                </div>
                <div>
                  <dt className="text-accent-muted">Last fetched</dt>
                  <dd className="mt-0.5 font-medium text-accent">
                    {source.lastFetchedAt ? formatDate(source.lastFetchedAt) : 'Never'}
                  </dd>
                </div>
              </dl>

              <div className="mt-4">
                <SourceActions
                  source={source}
                  isRefreshing={isRefreshing}
                  isDeleting={isDeleting}
                  isMutating={isMutating}
                  hasBulkDelete={deletingIds.length > 0}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onRefresh={onRefresh}
                  onToggleMute={onToggleMute}
                  onToggleBoost={onToggleBoost}
                  onReactivate={onReactivate}
                  fixLabel="Fix / Reactivate"
                />
              </div>
            </article>
          )
        })}
      </div>

      <div className="neo m-3 mb-4 hidden overflow-visible rounded-2xl p-3 sm:m-4 sm:mb-4 sm:p-4 lg:block">
        <div className="overflow-x-auto rounded-xl">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b border-transparent">
                <th scope="col" className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(input) => {
                      if (input) input.indeterminate = someSelected
                    }}
                    onChange={toggleSelectAll}
                    disabled={deletingIds.length > 0}
                    className="h-4 w-4 rounded border-border"
                    aria-label="Select all sources"
                  />
                </th>
                <th scope="col" className="max-w-[16rem] px-4 py-3 font-medium text-accent">
                  Source
                </th>
                <th scope="col" className="px-4 py-3 font-medium text-accent">
                  Category
                </th>
                <th scope="col" className="px-4 py-3 font-medium text-accent">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-medium text-accent">
                  Articles
                </th>
                <th scope="col" className="px-4 py-3 font-medium text-accent">
                  Retention
                </th>
                <th scope="col" className="px-4 py-3 font-medium text-accent">
                  Last Fetched
                </th>
                <th scope="col" className="px-4 py-3 font-medium text-accent">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {sources.map((source, index) => {
                const isRefreshing = refreshingId === source.id
                const isDeleting = deletingIdSet.has(source.id)
                const isMutating = mutatingId === source.id
                const isSelected = selectedIds.has(source.id)
                const isLast = index === sources.length - 1

                return (
                  <tr
                    key={source.id}
                    className={cn(
                      !isLast && 'border-b border-black/5 dark:border-white/5',
                      isSelected && 'bg-black/[0.03] dark:bg-white/[0.03]',
                      source.isMuted && 'opacity-70',
                    )}
                  >
                    <td className="px-4 py-4">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelected(source.id)}
                        disabled={deletingIds.length > 0}
                        className="h-4 w-4 rounded border-border"
                        aria-label={`Select ${source.name}`}
                      />
                    </td>
                    <td className="max-w-[16rem] px-4 py-4">
                      <div className="min-w-0 max-w-[16rem]">
                        <p className="truncate font-medium text-accent" title={source.name}>
                          {source.name}
                          {source.boost > 0 ? ' · Boosted' : ''}
                          {source.isMuted ? ' · Muted' : ''}
                        </p>
                        <p className="mt-0.5 text-xs text-accent-muted">
                          {SOURCE_TYPE_LABELS[source.type]}
                        </p>
                        <a
                          href={source.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 block truncate text-xs text-accent-muted hover:text-accent hover:underline"
                          title={source.url}
                        >
                          {source.url}
                        </a>
                        {source.lastError && (
                          <p className="mt-1 truncate text-xs text-danger-text" title={source.lastError}>
                            {source.lastError}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-accent-muted">
                      {getCategoryLabel(categories, source.category)}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={cn(
                          'inline-flex rounded-full px-3.5 py-1.5 text-xs font-medium',
                          SOURCE_STATUS_STYLES[source.status],
                        )}
                      >
                        {SOURCE_STATUS_LABELS[source.status]}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-accent-muted">{source.articleCount}</td>
                    <td className="px-4 py-4 text-accent-muted">
                      {getArticleTtlLabel(source.articleTtlDays)}
                    </td>
                    <td className="px-4 py-4 text-accent-muted">
                      {source.lastFetchedAt ? formatDate(source.lastFetchedAt) : 'Never'}
                    </td>
                    <td className="px-4 py-4">
                      <SourceActions
                        source={source}
                        isRefreshing={isRefreshing}
                        isDeleting={isDeleting}
                        isMutating={isMutating}
                        hasBulkDelete={deletingIds.length > 0}
                        onEdit={onEdit}
                        onDelete={onDelete}
                        onRefresh={onRefresh}
                        onToggleMute={onToggleMute}
                        onToggleBoost={onToggleBoost}
                        onReactivate={onReactivate}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
