import { useMemo, useState } from 'react'
import type { CategoryResponse } from '@gathr/shared'
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '../../hooks/useCategories'
import { cn } from '../../lib/utils'
import { ConfirmDialog } from '../common/ConfirmDialog'

const CATEGORIES_EXPANDED_KEY = 'gathr-sources-categories-expanded'

const getInitialExpanded = () => {
  if (typeof window === 'undefined') return true

  const stored = localStorage.getItem(CATEGORIES_EXPANDED_KEY)
  if (stored === 'true' || stored === 'false') return stored === 'true'

  return true
}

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

export const CategoryManager = () => {
  const { data: categories = [], isLoading, isError } = useCategories()
  const createMutation = useCreateCategory()
  const updateMutation = useUpdateCategory()
  const deleteMutation = useDeleteCategory()

  const [expanded, setExpanded] = useState(getInitialExpanded)
  const [searchQuery, setSearchQuery] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingLabel, setEditingLabel] = useState('')
  const [categoryPendingDelete, setCategoryPendingDelete] = useState<CategoryResponse | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return categories

    return categories.filter(
      (category) =>
        category.label.toLowerCase().includes(query) ||
        category.slug.toLowerCase().includes(query),
    )
  }, [categories, searchQuery])

  const toggleExpanded = () => {
    setExpanded((value) => {
      const next = !value
      localStorage.setItem(CATEGORIES_EXPANDED_KEY, String(next))
      return next
    })
  }

  const handleCreate = async () => {
    const label = newLabel.trim()
    if (label.length < 2) return

    await createMutation.mutateAsync({ label })
    setNewLabel('')
  }

  const handleStartEdit = (category: CategoryResponse) => {
    setEditingId(category.id)
    setEditingLabel(category.label)
  }

  const handleSaveEdit = async (category: CategoryResponse) => {
    const label = editingLabel.trim()
    if (label.length < 2) return

    await updateMutation.mutateAsync({
      id: category.id,
      input: { label },
    })
    setEditingId(null)
    setEditingLabel('')
  }

  const handleRequestDelete = (category: CategoryResponse) => {
    if (category.slug === 'GENERAL') return

    setCategoryPendingDelete(category)
  }

  const handleCancelDelete = () => {
    if (deletingId) return
    setCategoryPendingDelete(null)
  }

  const handleConfirmDelete = async () => {
    if (!categoryPendingDelete) return

    setDeletingId(categoryPendingDelete.id)

    try {
      await deleteMutation.mutateAsync(categoryPendingDelete.id)
      setCategoryPendingDelete(null)
    } catch {
      // API errors are surfaced via global toast from apiClient
    } finally {
      setDeletingId(null)
    }
  }

  const deleteDescription = categoryPendingDelete
    ? `Delete "${categoryPendingDelete.label}"? This permanently removes ${categoryPendingDelete.sourceCount} source${categoryPendingDelete.sourceCount === 1 ? '' : 's'} and ${categoryPendingDelete.articleCount} article${categoryPendingDelete.articleCount === 1 ? '' : 's'} in this category.`
    : ''

  const categorySummary =
    categories.length === 1 ? '1 category' : `${categories.length} categories`

  return (
    <section className="neo m-3 mb-8 overflow-visible rounded-2xl p-5 sm:m-4 sm:mb-8 sm:p-6">
      <button
        type="button"
        aria-label={expanded ? 'Collapse categories' : 'Expand categories'}
        aria-expanded={expanded}
        tabIndex={0}
        onClick={toggleExpanded}
        className={cn(
          'neo-focus flex w-full items-start justify-between gap-3 rounded-xl text-left',
          expanded && 'mb-5',
        )}
      >
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-accent">Categories</h3>
          <p className="mt-1 text-sm text-accent-muted">
            {expanded
              ? 'Create custom categories for your sources and feed filters. Deleting a category also deletes its sources and articles.'
              : `${categorySummary}. Expand to create, rename, or delete.`}
          </p>
        </div>
        <ChevronIcon expanded={expanded} />
      </button>

      {expanded && (
        <>
          <div className="relative mb-4">
            <label htmlFor="category-search" className="sr-only">
              Search categories
            </label>
            <input
              id="category-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search categories..."
              aria-label="Search categories"
              className="neo-inset neo-focus w-full rounded-xl py-2.5 pl-3 pr-9 text-sm text-accent outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear category search"
                tabIndex={0}
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-sm text-accent-muted hover:bg-surface-muted hover:text-accent"
              >
                ✕
              </button>
            )}
          </div>

          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              id="new-category-label"
              type="text"
              value={newLabel}
              onChange={(event) => setNewLabel(event.target.value)}
              placeholder="e.g. DevOps, Security, Mobile"
              aria-label="New category name"
              className="neo-inset neo-focus flex-1 rounded-xl px-3 py-2.5 text-sm text-accent outline-none"
            />
            <button
              type="button"
              aria-label="Create category"
              tabIndex={0}
              onClick={handleCreate}
              disabled={newLabel.trim().length < 2 || createMutation.isPending}
              className="neo-sm neo-press neo-focus rounded-xl bg-[#18181b] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              {createMutation.isPending ? 'Creating...' : 'Create Category'}
            </button>
          </div>

          {createMutation.isError && (
            <p className="mb-4 rounded-xl neo-inset px-3 py-2 text-sm text-danger-text">
              Could not create category. Try a different name.
            </p>
          )}

          {isLoading && <p className="text-sm text-accent-muted">Loading categories...</p>}

          {isError && (
            <p className="rounded-xl neo-inset px-3 py-2 text-sm text-danger-text">
              Could not load categories.
            </p>
          )}

          {!isLoading && !isError && filteredCategories.length === 0 && (
            <p className="rounded-xl neo-inset px-3 py-2 text-sm text-accent-muted">
              {searchQuery.trim()
                ? `No categories match “${searchQuery.trim()}”.`
                : 'No categories yet.'}
            </p>
          )}

          {!isLoading && !isError && filteredCategories.length > 0 && (
            <ul className="max-h-72 space-y-3 overflow-y-auto overscroll-contain p-1 sm:max-h-80">
              {filteredCategories.map((category) => {
                const isEditing = editingId === category.id
                const isDeleting = deletingId === category.id
                const canDelete = category.slug !== 'GENERAL'

                return (
                  <li
                    key={category.id}
                    className="neo-sm mx-1 flex flex-col gap-3 rounded-xl px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <input
                          type="text"
                          value={editingLabel}
                          onChange={(event) => setEditingLabel(event.target.value)}
                          aria-label={`Edit ${category.label}`}
                          className="neo-inset neo-focus w-full rounded-xl px-3 py-2 text-sm text-accent outline-none"
                        />
                      ) : (
                        <>
                          <p className="font-medium text-accent">{category.label}</p>
                          <p className="mt-0.5 text-xs text-accent-muted">
                            {category.slug}
                            {category.isDefault ? ' · Default' : ' · Custom'}
                            {' · '}
                            {category.sourceCount} sources · {category.articleCount} articles
                          </p>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            aria-label="Save category name"
                            tabIndex={0}
                            onClick={() => handleSaveEdit(category)}
                            disabled={updateMutation.isPending}
                            className="neo-sm neo-press neo-focus rounded-xl bg-accent px-3 py-1.5 text-xs font-medium text-on-accent disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            aria-label="Cancel edit"
                            tabIndex={0}
                            onClick={() => setEditingId(null)}
                            className="neo-sm neo-press neo-focus rounded-xl px-3 py-1.5 text-xs font-medium text-accent"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            aria-label={`Rename ${category.label}`}
                            tabIndex={0}
                            onClick={() => handleStartEdit(category)}
                            className="neo-sm neo-press neo-focus rounded-xl px-3 py-1.5 text-xs font-medium text-accent"
                          >
                            Rename
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              aria-label={`Delete ${category.label}`}
                              tabIndex={0}
                              onClick={() => handleRequestDelete(category)}
                              disabled={isDeleting}
                              className="neo-sm neo-press neo-focus rounded-xl px-3 py-1.5 text-xs font-medium text-danger-text disabled:opacity-50"
                            >
                              {isDeleting ? 'Deleting...' : 'Delete'}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={categoryPendingDelete !== null}
        title="Delete category?"
        description={deleteDescription}
        confirmLabel="Delete category"
        isPending={deletingId !== null}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </section>
  )
}
