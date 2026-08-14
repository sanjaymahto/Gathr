import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { SourceResponse } from '@gathr/shared'
import { CategoryManager } from '../components/categories/CategoryManager'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { SourceList } from '../components/sources/SourceList'
import { SourceWizard } from '../components/sources/SourceWizard'
import {
  useDeleteSource,
  useDeleteSources,
  useReactivateSource,
  useRefreshSource,
  useSources,
  useToggleSourceBoost,
  useToggleSourceMute,
} from '../hooks/useSources'

type WizardView =
  | { mode: 'closed' }
  | { mode: 'add' }
  | { mode: 'edit'; source: SourceResponse }

export const SourcesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const { data: sources = [], isLoading, isError } = useSources()
  const deleteMutation = useDeleteSource()
  const deleteManyMutation = useDeleteSources()
  const refreshMutation = useRefreshSource()
  const muteMutation = useToggleSourceMute()
  const boostMutation = useToggleSourceBoost()
  const reactivateMutation = useReactivateSource()

  const [wizard, setWizard] = useState<WizardView>({ mode: 'closed' })
  const [refreshingId, setRefreshingId] = useState<string | null>(null)
  const [mutatingId, setMutatingId] = useState<string | null>(null)
  const [deletingIds, setDeletingIds] = useState<string[]>([])
  const [sourcesPendingDelete, setSourcesPendingDelete] = useState<SourceResponse[] | null>(null)

  useEffect(() => {
    if (searchParams.get('mode') !== 'add') return
    setWizard({ mode: 'add' })
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams])

  const handleOpenAdd = () => {
    setWizard({ mode: 'add' })
  }

  const handleOpenEdit = (source: SourceResponse) => {
    setWizard({ mode: 'edit', source })
  }

  const handleCloseWizard = () => {
    setWizard({ mode: 'closed' })
  }

  const handleDelete = (source: SourceResponse) => {
    setSourcesPendingDelete([source])
  }

  const handleDeleteMany = (selected: SourceResponse[]) => {
    if (selected.length === 0) return
    setSourcesPendingDelete(selected)
  }

  const handleCancelDelete = () => {
    if (deletingIds.length > 0) return
    setSourcesPendingDelete(null)
  }

  const handleConfirmDelete = async () => {
    if (!sourcesPendingDelete || sourcesPendingDelete.length === 0) return

    const ids = sourcesPendingDelete.map((source) => source.id)
    setDeletingIds(ids)

    try {
      if (ids.length === 1) {
        await deleteMutation.mutateAsync(ids[0])
      } else {
        await deleteManyMutation.mutateAsync(ids)
      }

      if (
        wizard.mode === 'edit' &&
        sourcesPendingDelete.some((source) => source.id === wizard.source.id)
      ) {
        setWizard({ mode: 'closed' })
      }

      setSourcesPendingDelete(null)
    } catch {
      // API errors are surfaced via global toast from apiClient
    } finally {
      setDeletingIds([])
    }
  }

  const handleRefresh = async (source: SourceResponse) => {
    setRefreshingId(source.id)
    try {
      await refreshMutation.mutateAsync(source.id)
    } finally {
      setRefreshingId(null)
    }
  }

  const handleToggleMute = async (source: SourceResponse) => {
    setMutatingId(source.id)
    try {
      await muteMutation.mutateAsync(source)
    } finally {
      setMutatingId(null)
    }
  }

  const handleToggleBoost = async (source: SourceResponse) => {
    setMutatingId(source.id)
    try {
      await boostMutation.mutateAsync(source)
    } finally {
      setMutatingId(null)
    }
  }

  const handleReactivate = async (source: SourceResponse) => {
    setMutatingId(source.id)
    try {
      await reactivateMutation.mutateAsync(source)
    } finally {
      setMutatingId(null)
    }
  }

  const pendingCount = sourcesPendingDelete?.length ?? 0
  const pendingArticleCount =
    sourcesPendingDelete?.reduce((total, source) => total + source.articleCount, 0) ?? 0
  const deleteTitle =
    pendingCount === 1
      ? `Delete "${sourcesPendingDelete?.[0]?.name ?? 'source'}"?`
      : `Delete ${pendingCount} sources?`
  const deleteDescription =
    pendingCount === 1
      ? `This removes the source and all ${pendingArticleCount} articles from your feed. This action cannot be undone.`
      : `This removes ${pendingCount} sources and all ${pendingArticleCount} related articles from your feed. This action cannot be undone.`

  const listProps = {
    sources,
    onEdit: handleOpenEdit,
    onDelete: handleDelete,
    onDeleteMany: handleDeleteMany,
    onRefresh: handleRefresh,
    onToggleMute: handleToggleMute,
    onToggleBoost: handleToggleBoost,
    onReactivate: handleReactivate,
    refreshingId,
    deletingIds,
    mutatingId,
  }

  return (
    <div className="flex h-full flex-col overflow-hidden px-4 sm:px-6">
      <header className="flex shrink-0 flex-col gap-3 border-border py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-accent sm:text-2xl">Sources</h2>
          <p className="mt-1 text-sm text-accent-muted">
            Manage feeds and categories. Changes sync to your article feed automatically.
          </p>
        </div>
        {wizard.mode === 'closed' && (
          <button
            type="button"
            aria-label="Add new source"
            tabIndex={0}
            onClick={handleOpenAdd}
            className="neo-sm neo-press neo-focus shrink-0 self-start rounded-xl bg-[#18181b] px-2.5 py-1.5 text-xs font-medium text-white"
          >
            + Add Source
          </button>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto pb-6">
        {wizard.mode === 'closed' && <CategoryManager />}

        {wizard.mode !== 'closed' && (
          <SourceWizard
            mode={wizard.mode}
            source={wizard.mode === 'edit' ? wizard.source : undefined}
            onComplete={handleCloseWizard}
            onCancel={handleCloseWizard}
          />
        )}

        {isLoading && (
          <p className="text-sm text-accent-muted">Loading sources...</p>
        )}

        {isError && (
          <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger-text">
            Could not load sources. Make sure the API is running.
          </p>
        )}

        {!isLoading && !isError && wizard.mode === 'closed' && (
          <SourceList {...listProps} />
        )}

        {!isLoading && !isError && wizard.mode !== 'closed' && sources.length > 0 && (
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-accent-muted">
              Your Sources
            </h3>
            <SourceList {...listProps} />
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(sourcesPendingDelete)}
        title={deleteTitle}
        description={deleteDescription}
        confirmLabel={pendingCount === 1 ? 'Delete source' : `Delete ${pendingCount} sources`}
        isPending={deletingIds.length > 0}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </div>
  )
}
