import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { KnownCategorySlug } from '@gathr/shared'
import { ApiClientError } from '../api/client'
import { MySpaceCoverFields } from '../components/myspace/MySpaceCoverFields'
import {
  useCreateMySpaceArticle,
  useMySpaceArticle,
  useUpdateMySpaceArticle,
} from '../hooks/useMySpace'
import { cn } from '../lib/utils'

const MarkdownEditor = lazy(() =>
  import('../components/myspace/MarkdownEditor').then((module) => ({
    default: module.MarkdownEditor,
  })),
)

export const MySpaceEditorPage = () => {
  const { id } = useParams<{ id: string }>()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const { data: existing, isLoading, isError, error } = useMySpaceArticle(id)
  const createMutation = useCreateMySpaceArticle()
  const updateMutation = useUpdateMySpaceArticle()

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [category, setCategory] = useState<string>(KnownCategorySlug.GENERAL)
  const [coverImage, setCoverImage] = useState<string | null>(null)
  const [initialized, setInitialized] = useState(!isEditing)
  const [formError, setFormError] = useState<string | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)

  useEffect(() => {
    if (!isEditing) {
      setTitle('')
      setContent('')
      setCategory(KnownCategorySlug.GENERAL)
      setCoverImage(null)
      setInitialized(true)
      return
    }

    if (existing) {
      setTitle(existing.title)
      setContent(existing.content)
      setCategory(existing.category)
      setCoverImage(existing.coverImage)
      setInitialized(true)
    }
  }, [existing, isEditing])

  useEffect(() => {
    if (!imageError) return
    const timer = window.setTimeout(() => setImageError(null), 5000)
    return () => window.clearTimeout(timer)
  }, [imageError])

  const handleImageError = useCallback((message: string) => {
    setImageError(message)
  }, [])

  const isPending = createMutation.isPending || updateMutation.isPending

  const handleSave = async () => {
    setFormError(null)
    const trimmedTitle = title.trim()
    const trimmedContent = content.trim()

    if (!trimmedTitle) {
      setFormError('Title is required.')
      return
    }

    if (!trimmedContent) {
      setFormError('Content is required.')
      return
    }

    try {
      if (isEditing && id) {
        const article = await updateMutation.mutateAsync({
          id,
          title: trimmedTitle,
          content: trimmedContent,
          category,
          coverImage,
        })
        navigate(`/my-space/${article.id}`)
        return
      }

      const article = await createMutation.mutateAsync({
        title: trimmedTitle,
        content: trimmedContent,
        category,
        coverImage,
      })
      navigate(`/my-space/${article.id}`)
    } catch (err) {
      const message =
        err instanceof ApiClientError ? err.message : 'Could not save article. Please try again.'
      setFormError(message)
    }
  }

  if (isEditing && isLoading) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-accent-muted">
        Loading article…
      </div>
    )
  }

  if (isEditing && isError) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="text-sm text-danger-text">
          {error instanceof ApiClientError ? error.message : 'Article not found.'}
        </p>
        <Link to="/my-space" className="mt-4 inline-block text-sm font-medium text-accent">
          ← Back to My Space
        </Link>
      </div>
    )
  }

  if (!initialized) {
    return null
  }

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-surface">
      {imageError && (
        <div
          role="alert"
          className="absolute left-1/2 top-4 z-50 w-[min(92vw,28rem)] -translate-x-1/2 rounded-xl border border-danger-text/30 bg-danger-bg px-4 py-3 text-sm text-danger-text shadow-lg"
        >
          <div className="flex items-start justify-between gap-3">
            <p>{imageError}</p>
            <button
              type="button"
              aria-label="Dismiss image error"
              tabIndex={0}
              onClick={() => setImageError(null)}
              className="shrink-0 rounded-md px-1.5 py-0.5 text-danger-text/80 hover:bg-black/5"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="sticky top-0 z-10 border-b border-border/60 bg-surface/80 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3">
          <Link
            to={isEditing && id ? `/my-space/${id}` : '/my-space'}
            className="text-sm text-accent-muted transition-colors hover:text-accent"
          >
            ← Cancel
          </Link>
          <button
            type="button"
            aria-label="Save draft"
            tabIndex={0}
            onClick={() => void handleSave()}
            disabled={isPending}
            className={cn(
              'rounded-lg bg-accent px-4 py-2 text-sm font-medium text-on-accent transition-opacity hover:opacity-90',
              isPending && 'opacity-50',
            )}
          >
            {isPending ? 'Saving…' : 'Save draft'}
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
          <input
            type="text"
            aria-label="Article title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Untitled"
            className="w-full border-0 bg-transparent text-[2rem] font-bold leading-tight tracking-tight text-accent outline-none placeholder:text-accent-muted/50 sm:text-[2.5rem]"
          />

          <MySpaceCoverFields
            category={category}
            coverImage={coverImage}
            onCategoryChange={setCategory}
            onCoverImageChange={setCoverImage}
            onError={handleImageError}
          />

          {formError && (
            <p className="mt-4 text-sm text-danger-text" role="alert">
              {formError}
            </p>
          )}

          <div className="mt-8">
            <Suspense
              fallback={
                <div className="py-8 text-sm text-accent-muted">Loading editor…</div>
              }
            >
              <MarkdownEditor
                key={id ?? 'new'}
                markdown={content}
                onChange={setContent}
                onImageError={handleImageError}
                placeholder="Press Enter to continue with an empty page, or just start writing…"
              />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}
