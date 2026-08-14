import { useRef, useState } from 'react'
import { KnownCategorySlug, type ArticleCategory } from '@gathr/shared'
import { ApiClientError } from '../../api/client'
import { useCategories, useCreateCategory } from '../../hooks/useCategories'
import { getRandomUnsplashCover } from '../../lib/articleMedia'
import { cn } from '../../lib/utils'
import { uploadMySpaceImage } from './imageUpload'
import { UnsplashSearchModal } from './UnsplashSearchModal'

type MySpaceCoverFieldsProps = {
  category: ArticleCategory | string
  coverImage: string | null
  onCategoryChange: (category: string) => void
  onCoverImageChange: (coverImage: string | null) => void
  onError?: (message: string) => void
}

export const MySpaceCoverFields = ({
  category,
  coverImage,
  onCategoryChange,
  onCoverImageChange,
  onError,
}: MySpaceCoverFieldsProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { data: categories = [] } = useCategories()
  const createCategory = useCreateCategory()
  const [isUploading, setIsUploading] = useState(false)
  const [isUnsplashOpen, setIsUnsplashOpen] = useState(false)
  const [isCreatingCategory, setIsCreatingCategory] = useState(false)
  const [newCategoryLabel, setNewCategoryLabel] = useState('')
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [pendingCategory, setPendingCategory] = useState<{ slug: string; label: string } | null>(
    null,
  )

  const categoryOptions = (() => {
    const options =
      categories.length > 0
        ? categories.map((item) => ({ slug: item.slug, label: item.label }))
        : [{ slug: KnownCategorySlug.GENERAL, label: 'General' }]

    if (pendingCategory && !options.some((item) => item.slug === pendingCategory.slug)) {
      return [...options, pendingCategory]
    }

    return options
  })()

  const categorySearchHint =
    categoryOptions.find((item) => item.slug === category)?.label ?? 'technology'

  const handleRandomCover = () => {
    onCoverImageChange(getRandomUnsplashCover(category, coverImage))
  }

  const handleUploadClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setIsUploading(true)
    try {
      const dataUrl = await uploadMySpaceImage(file)
      onCoverImageChange(dataUrl)
    } catch (error) {
      onError?.(error instanceof Error ? error.message : 'Could not upload cover image.')
    } finally {
      setIsUploading(false)
    }
  }

  const handleOpenCreateCategory = () => {
    setIsCreatingCategory(true)
    setCategoryError(null)
    setNewCategoryLabel('')
  }

  const handleCancelCreateCategory = () => {
    if (createCategory.isPending) return
    setIsCreatingCategory(false)
    setCategoryError(null)
    setNewCategoryLabel('')
  }

  const handleCreateCategory = async () => {
    const label = newCategoryLabel.trim()
    if (label.length < 2) {
      setCategoryError('Category name must be at least 2 characters.')
      return
    }

    setCategoryError(null)

    try {
      const created = await createCategory.mutateAsync({ label })
      setPendingCategory({ slug: created.slug, label: created.label })
      onCategoryChange(created.slug)
      setIsCreatingCategory(false)
      setNewCategoryLabel('')
    } catch (error) {
      setCategoryError(
        error instanceof ApiClientError
          ? error.message
          : 'Could not create category. Please try again.',
      )
    }
  }

  return (
    <div className="mt-6 space-y-4">
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wider text-accent-muted">
            Category
          </span>
          {!isCreatingCategory && (
            <button
              type="button"
              aria-label="Create a new category"
              tabIndex={0}
              onClick={handleOpenCreateCategory}
              className="text-xs font-medium text-accent transition-colors hover:text-accent-muted"
            >
              + New category
            </button>
          )}
        </div>

        {isCreatingCategory ? (
          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                aria-label="New category name"
                value={newCategoryLabel}
                onChange={(event) => setNewCategoryLabel(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void handleCreateCategory()
                  }
                  if (event.key === 'Escape') {
                    event.preventDefault()
                    handleCancelCreateCategory()
                  }
                }}
                placeholder="e.g. DevOps, Security, Mobile"
                autoFocus
                className="min-w-0 flex-1 rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-accent outline-none focus:border-accent-muted"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="Save new category"
                  tabIndex={0}
                  onClick={() => void handleCreateCategory()}
                  disabled={newCategoryLabel.trim().length < 2 || createCategory.isPending}
                  className="rounded-lg bg-accent px-3 py-2 text-sm font-medium text-on-accent disabled:opacity-50"
                >
                  {createCategory.isPending ? 'Creating…' : 'Create'}
                </button>
                <button
                  type="button"
                  aria-label="Cancel creating category"
                  tabIndex={0}
                  onClick={handleCancelCreateCategory}
                  disabled={createCategory.isPending}
                  className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-accent disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            </div>
            {categoryError && (
              <p className="text-sm text-danger-text" role="alert">
                {categoryError}
              </p>
            )}
          </div>
        ) : (
          <select
            aria-label="Article category"
            value={category}
            onChange={(event) => onCategoryChange(event.target.value)}
            className="w-full rounded-lg border border-border bg-surface-card px-3 py-2 text-sm text-accent outline-none focus:border-accent-muted"
          >
            {categoryOptions.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.label}
              </option>
            ))}
          </select>
        )}
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-accent-muted">
          Cover image
        </p>

        <div className="overflow-hidden rounded-xl border border-border bg-surface-muted">
          {coverImage ? (
            <img
              src={coverImage}
              alt="Article cover preview"
              className="aspect-video w-full object-cover"
              onError={() => {
                onCoverImageChange(null)
                onError?.('Cover image failed to load. Try Unsplash again or upload one.')
              }}
            />
          ) : (
            <div className="flex aspect-video items-center justify-center px-4 text-center text-sm text-accent-muted">
              No cover yet — upload one or search Unsplash.
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            aria-label="Upload cover image"
            tabIndex={0}
            onClick={handleUploadClick}
            disabled={isUploading}
            className={cn(
              'rounded-lg border border-border px-3 py-2 text-sm font-medium text-accent transition-colors hover:bg-surface-muted',
              isUploading && 'opacity-50',
            )}
          >
            {isUploading ? 'Uploading…' : 'Upload'}
          </button>
          <button
            type="button"
            aria-label="Search Unsplash for a cover image"
            tabIndex={0}
            onClick={() => setIsUnsplashOpen(true)}
            className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-accent transition-colors hover:bg-surface-muted"
          >
            Unsplash
          </button>
          <button
            type="button"
            aria-label="Use a random Unsplash cover"
            tabIndex={0}
            onClick={handleRandomCover}
            className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-accent transition-colors hover:bg-surface-muted"
          >
            Random
          </button>
          {coverImage && (
            <button
              type="button"
              aria-label="Remove cover image"
              tabIndex={0}
              onClick={() => onCoverImageChange(null)}
              className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-danger-text transition-colors hover:bg-danger-bg"
            >
              Remove
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => void handleFileChange(event)}
        />
      </div>

      <UnsplashSearchModal
        isOpen={isUnsplashOpen}
        initialQuery={categorySearchHint}
        onClose={() => setIsUnsplashOpen(false)}
        onSelect={(photo) => {
          onCoverImageChange(photo.url)
          setIsUnsplashOpen(false)
        }}
      />
    </div>
  )
}
