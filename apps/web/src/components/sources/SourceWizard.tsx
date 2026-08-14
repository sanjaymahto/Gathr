import { useEffect, useState } from 'react'
import {
  ARTICLE_TTL_OPTIONS,
  ExtractionMode,
  FETCH_FREQUENCY_OPTIONS,
  KnownCategorySlug,
  SourceStatus,
  SourceType,
  type SourcePreviewResponse,
  type SourceResponse,
} from '@gathr/shared'
import {
  useCreateSource,
  usePreviewSource,
  useUpdateSource,
} from '../../hooks/useSources'
import { useCategories, useCreateCategory } from '../../hooks/useCategories'
import { cn } from '../../lib/utils'
import { SOURCE_STATUS_LABELS, SOURCE_TYPE_LABELS, getArticleTtlLabel } from '../../lib/sourceLabels'
import { SourcePreviewList } from './SourcePreviewList'

type WizardMode = 'add' | 'edit'

type SourceWizardProps = {
  mode: WizardMode
  source?: SourceResponse
  onComplete: () => void
  onCancel: () => void
}

type WizardStep = 1 | 2 | 3

const ADD_STEPS = [
  { step: 1 as const, label: 'URL' },
  { step: 2 as const, label: 'Configure' },
  { step: 3 as const, label: 'Review' },
]

const EDIT_STEPS = [
  { step: 1 as const, label: 'Configure' },
  { step: 2 as const, label: 'Review' },
]

export const SourceWizard = ({ mode, source, onComplete, onCancel }: SourceWizardProps) => {
  const isEdit = mode === 'edit'
  const steps = isEdit ? EDIT_STEPS : ADD_STEPS
  const maxStep = steps.length as WizardStep

  const { data: categories = [] } = useCategories()
  const createCategoryMutation = useCreateCategory()
  const previewMutation = usePreviewSource()
  const createMutation = useCreateSource()
  const updateMutation = useUpdateSource()

  const [currentStep, setCurrentStep] = useState<WizardStep>(1)
  const [url, setUrl] = useState(source?.url ?? '')
  const [name, setName] = useState(source?.name ?? '')
  const [type, setType] = useState<SourceType>(source?.type ?? SourceType.WEBSITE)
  const [rssUrl, setRssUrl] = useState(source?.rssUrl ?? '')
  const [extractionMode, setExtractionMode] = useState<ExtractionMode>(
    source?.extractionMode ?? ExtractionMode.DIRECT,
  )
  const [category, setCategory] = useState<string>(
    source?.category ?? KnownCategorySlug.GENERAL,
  )
  const [isCreatingCategory, setIsCreatingCategory] = useState(false)
  const [newCategoryLabel, setNewCategoryLabel] = useState('')
  const [pendingCategory, setPendingCategory] = useState<{ slug: string; label: string } | null>(
    null,
  )
  const [fetchFrequency, setFetchFrequency] = useState(source?.fetchFrequency ?? 60)
  const [articleTtlDays, setArticleTtlDays] = useState(source?.articleTtlDays ?? 0)
  const [status, setStatus] = useState<SourceStatus>(source?.status ?? SourceStatus.ACTIVE)
  const [boost, setBoost] = useState(source?.boost ?? 0)
  const [preview, setPreview] = useState<SourcePreviewResponse | null>(null)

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

  const selectedCategoryLabel =
    categoryOptions.find((item) => item.slug === category)?.label ?? category

  const handleCreateCategory = async () => {
    const label = newCategoryLabel.trim()
    if (label.length < 2) return

    try {
      const created = await createCategoryMutation.mutateAsync({ label })
      setPendingCategory({ slug: created.slug, label: created.label })
      setCategory(created.slug)
      setNewCategoryLabel('')
      setIsCreatingCategory(false)
    } catch {
      // Error surface via createCategoryMutation.isError
    }
  }

  const handleNewCategoryKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      void handleCreateCategory()
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      if (createCategoryMutation.isPending) return
      setIsCreatingCategory(false)
      setNewCategoryLabel('')
      createCategoryMutation.reset()
    }
  }

  useEffect(() => {
    if (isEdit || !url || !/^https?:\/\/.+/i.test(url)) return

    const timer = setTimeout(() => {
      previewMutation.mutate(url, {
        onSuccess: (result) => {
          setPreview(result)
          setName(result.name)
          setType(result.detectedType)
          setRssUrl(result.rssUrl ?? '')
          setExtractionMode(result.extractionMode)
          setCategory(result.suggestedCategory)
        },
      })
    }, 500)

    return () => clearTimeout(timer)
  }, [url, isEdit])

  const isSaving = createMutation.isPending || updateMutation.isPending
  const isPreviewLoading = previewMutation.isPending

  const handleNext = () => {
    if (currentStep >= maxStep) return
    setCurrentStep((step) => (step + 1) as WizardStep)
  }

  const handleBack = () => {
    if (currentStep <= 1) return
    setCurrentStep((step) => (step - 1) as WizardStep)
  }

  const handleSave = async () => {
    if (isEdit && source) {
      await updateMutation.mutateAsync({
        id: source.id,
        input: {
          name,
          category,
          fetchFrequency,
          articleTtlDays: articleTtlDays || null,
          status,
          boost,
        },
      })
      onComplete()
      return
    }

    await createMutation.mutateAsync({
      name,
      type,
      url,
      rssUrl: rssUrl || undefined,
      category,
      fetchFrequency,
      articleTtlDays: articleTtlDays || undefined,
      extractionMode,
    })
    onComplete()
  }

  const canProceedFromUrl = Boolean(url && /^https?:\/\/.+/i.test(url) && preview?.isValid)
  const canProceedFromConfigure = Boolean(name.trim())

  const renderStepIndicator = () => (
    <ol className="mb-8 flex items-center gap-2" aria-label="Wizard steps">
      {steps.map((item, index) => {
        const isActive = currentStep === item.step
        const isComplete = currentStep > item.step

        return (
          <li key={item.step} className="flex flex-1 items-center gap-2">
            <div
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-medium',
                isActive && 'neo-selected',
                isComplete && 'neo-sm text-accent',
                !isActive && !isComplete && 'neo-inset text-accent-muted',
              )}
              aria-current={isActive ? 'step' : undefined}
            >
              {item.step}
            </div>
            <span
              className={cn(
                'hidden text-sm sm:inline',
                isActive ? 'font-medium text-accent' : 'text-accent-muted',
              )}
            >
              {item.label}
            </span>
            {index < steps.length - 1 && (
              <div className="mx-1 hidden h-px flex-1 bg-border sm:block" aria-hidden="true" />
            )}
          </li>
        )
      })}
    </ol>
  )

  const renderUrlStep = () => (
    <div className="space-y-4">
      <div>
        <label htmlFor="wizard-url" className="mb-1 block text-sm font-medium text-accent">
          Source URL
        </label>
        <input
          id="wizard-url"
          type="url"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://example.com/blog or RSS feed URL"
          className="neo-inset neo-focus w-full rounded-xl px-3 py-3 text-sm text-accent outline-none"
        />
        <p className="mt-1 text-xs text-accent-muted">
          Paste a blog, newsletter, or RSS URL. We will detect the type and fetch a preview.
        </p>
      </div>

      {isPreviewLoading && (
        <p className="text-sm text-accent-muted">Detecting source and fetching preview...</p>
      )}

      {previewMutation.isError && (
        <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger-text">
          Could not preview this source. Check the URL and try again.
        </p>
      )}

      {preview && !preview.isValid && (
        <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger-text">
          {preview.validationMessage ?? 'This URL will not yield articles we can fetch.'}
        </p>
      )}

      {preview?.isValid && (
        <div className="neo-sm rounded-xl p-4">
          <p className="text-sm font-medium text-accent">
            Detected: {SOURCE_TYPE_LABELS[preview.detectedType]}
          </p>
          <p className="mt-1 text-sm text-accent-muted">{preview.name}</p>
          {preview.rssUrl && preview.rssUrl !== preview.url && (
            <p className="mt-2 break-all text-xs text-accent-muted">
              Using feed: {preview.rssUrl}
            </p>
          )}
          {preview.previewArticles.length > 0 && (
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-accent-muted">
                Preview
              </p>
              <SourcePreviewList articles={preview.previewArticles} />
            </div>
          )}
        </div>
      )}
    </div>
  )

  const renderConfigureStep = () => (
    <div className="space-y-4">
      {isEdit && source && (
        <div className="neo-sm rounded-xl p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent-muted">Source URL</p>
          <p className="mt-1 break-all text-sm text-accent">{source.url}</p>
          <p className="mt-2 text-xs text-accent-muted">
            {SOURCE_TYPE_LABELS[source.type]} · {source.articleCount} articles
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="wizard-name" className="mb-1 block text-sm font-medium text-accent">
            Display Name
          </label>
          <input
            id="wizard-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="neo-inset neo-focus w-full rounded-xl px-3 py-3 text-sm text-accent outline-none"
          />
        </div>

        {!isEdit && (
          <div>
            <label htmlFor="wizard-type" className="mb-1 block text-sm font-medium text-accent">
              Detected Type
            </label>
            <input
              id="wizard-type"
              type="text"
              value={SOURCE_TYPE_LABELS[type]}
              readOnly
              className="neo-inset w-full rounded-xl px-3 py-3 text-sm text-accent-muted"
            />
          </div>
        )}
      </div>

      {!isEdit && rssUrl && (
        <div>
          <label htmlFor="wizard-rss" className="mb-1 block text-sm font-medium text-accent">
            RSS URL
          </label>
          <input
            id="wizard-rss"
            type="url"
            value={rssUrl}
            onChange={(event) => setRssUrl(event.target.value)}
            className="neo-inset neo-focus w-full rounded-xl px-3 py-3 text-sm text-accent outline-none"
          />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
        <div>
          <div className="mb-1 flex min-h-8 items-center justify-between gap-2">
            <label htmlFor="wizard-category" className="block text-sm font-medium text-accent">
              Category
            </label>
            {!isCreatingCategory && (
              <button
                type="button"
                aria-label="Create new category"
                tabIndex={0}
                onClick={() => {
                  setIsCreatingCategory(true)
                  createCategoryMutation.reset()
                }}
                className="neo-sm neo-press neo-focus rounded-xl px-2.5 py-1 text-xs font-medium text-accent"
              >
                + New category
              </button>
            )}
          </div>

          {isCreatingCategory ? (
            <div className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="wizard-new-category"
                  type="text"
                  value={newCategoryLabel}
                  onChange={(event) => setNewCategoryLabel(event.target.value)}
                  onKeyDown={handleNewCategoryKeyDown}
                  placeholder="e.g. DevOps, Security"
                  aria-label="New category name"
                  autoFocus
                  className="neo-inset neo-focus min-w-0 flex-1 rounded-xl px-3 py-3 text-sm text-accent outline-none"
                />
                <button
                  type="button"
                  aria-label="Create category"
                  tabIndex={0}
                  onClick={() => void handleCreateCategory()}
                  disabled={
                    newCategoryLabel.trim().length < 2 || createCategoryMutation.isPending
                  }
                  className="neo-sm neo-press neo-focus rounded-xl bg-accent px-3 py-2 text-sm font-medium text-on-accent disabled:opacity-50"
                >
                  {createCategoryMutation.isPending ? 'Creating...' : 'Create'}
                </button>
                <button
                  type="button"
                  aria-label="Cancel create category"
                  tabIndex={0}
                  onClick={() => {
                    if (createCategoryMutation.isPending) return
                    setIsCreatingCategory(false)
                    setNewCategoryLabel('')
                    createCategoryMutation.reset()
                  }}
                  disabled={createCategoryMutation.isPending}
                  className="neo-sm neo-press neo-focus rounded-xl px-3 py-2 text-sm font-medium text-accent disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
              {createCategoryMutation.isError && (
                <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger-text">
                  Could not create category. Try a different name.
                </p>
              )}
            </div>
          ) : (
            <>
              <select
                id="wizard-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="neo-inset neo-focus w-full rounded-xl px-3 py-3 text-sm text-accent outline-none"
              >
                {categoryOptions.map((option) => (
                  <option key={option.slug} value={option.slug}>
                    {option.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-accent-muted">
                Articles from this source use this category in your feed.
              </p>
            </>
          )}
        </div>

        <div>
          <div className="mb-1 flex min-h-8 items-center">
            <label htmlFor="wizard-frequency" className="block text-sm font-medium text-accent">
              Fetch Frequency
            </label>
          </div>
          <select
            id="wizard-frequency"
            value={fetchFrequency}
            onChange={(event) => setFetchFrequency(Number(event.target.value))}
            className="neo-inset neo-focus w-full rounded-xl px-3 py-3 text-sm text-accent outline-none"
          >
            {FETCH_FREQUENCY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-1 flex min-h-8 items-center">
            <label htmlFor="wizard-ttl" className="block text-sm font-medium text-accent">
              Article Retention
            </label>
          </div>
          <select
            id="wizard-ttl"
            value={articleTtlDays}
            onChange={(event) => setArticleTtlDays(Number(event.target.value))}
            className="neo-inset neo-focus w-full rounded-xl px-3 py-3 text-sm text-accent outline-none"
          >
            {ARTICLE_TTL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-accent-muted">
            How long to keep articles after they appear in your feed. Saved articles are kept.
          </p>
        </div>
      </div>

      {isEdit && (
        <div>
          <label htmlFor="wizard-status" className="mb-1 block text-sm font-medium text-accent">
            Status
          </label>
          <select
            id="wizard-status"
            value={status}
            onChange={(event) => setStatus(event.target.value as SourceStatus)}
            className="neo-inset neo-focus w-full rounded-xl px-3 py-3 text-sm text-accent outline-none sm:max-w-xs"
          >
            {Object.entries(SOURCE_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-accent-muted">
            Paused sources stop fetching. Reactivating will pull new articles.
          </p>
          {source?.lastError && (
            <p className="mt-2 rounded-lg bg-danger-bg px-3 py-2 text-xs text-danger-text" role="alert">
              Last error: {source.lastError}
              {source.consecutiveFailures > 0
                ? ` (${source.consecutiveFailures} consecutive failures)`
                : ''}
            </p>
          )}
        </div>
      )}

      <label className="flex items-start gap-3 rounded-xl px-1 py-1">
        <input
          type="checkbox"
          checked={boost > 0}
          onChange={(event) => setBoost(event.target.checked ? 1 : 0)}
          className="mt-1 h-4 w-4 rounded border-border"
          aria-label="Boost this source in For You"
        />
        <span>
          <span className="block text-sm font-medium text-accent">Boost in For You</span>
          <span className="mt-0.5 block text-xs text-accent-muted">
            Raise articles from this source in your personalized ranking.
          </span>
        </span>
      </label>
    </div>
  )

  const renderReviewStep = () => (
    <div className="space-y-4">
      <div className="neo-sm rounded-xl p-4">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-accent-muted">Name</dt>
            <dd className="mt-1 text-sm text-accent">{name}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-accent-muted">Category</dt>
            <dd className="mt-1 text-sm text-accent">{selectedCategoryLabel}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-accent-muted">Type</dt>
            <dd className="mt-1 text-sm text-accent">{SOURCE_TYPE_LABELS[type]}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-accent-muted">Fetch</dt>
            <dd className="mt-1 text-sm text-accent">
              {FETCH_FREQUENCY_OPTIONS.find((item) => item.value === fetchFrequency)?.label}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-accent-muted">Retention</dt>
            <dd className="mt-1 text-sm text-accent">{getArticleTtlLabel(articleTtlDays || null)}</dd>
          </div>
          {isEdit && (
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-accent-muted">Status</dt>
              <dd className="mt-1 text-sm text-accent">{SOURCE_STATUS_LABELS[status]}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-accent-muted">Boost</dt>
            <dd className="mt-1 text-sm text-accent">{boost > 0 ? 'On' : 'Off'}</dd>
          </div>
          {!isEdit && (
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wider text-accent-muted">URL</dt>
              <dd className="mt-1 break-all text-sm text-accent">{url}</dd>
            </div>
          )}
        </dl>
      </div>

      {isEdit && source && category !== source.category && (
        <p className="rounded-lg bg-surface-muted px-3 py-2 text-sm text-accent-muted">
          Changing the category will update all {source.articleCount} existing articles from this source.
        </p>
      )}

      {isEdit && source && (articleTtlDays || null) !== source.articleTtlDays && (
        <p className="rounded-lg bg-surface-muted px-3 py-2 text-sm text-accent-muted">
          Changing retention will remove articles older than the new window (based on when they were added to your feed). Saved articles are kept.
        </p>
      )}

      {!isEdit && preview && (
        <div>
          <h3 className="mb-2 text-sm font-medium text-accent">Preview (latest 5)</h3>
          <SourcePreviewList articles={preview.previewArticles} />
        </div>
      )}

      {(createMutation.isError || updateMutation.isError) && (
        <p className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger-text">
          Could not save source. Please try again.
        </p>
      )}
    </div>
  )

  const renderStepContent = () => {
    if (isEdit) {
      if (currentStep === 1) return renderConfigureStep()
      return renderReviewStep()
    }

    if (currentStep === 1) return renderUrlStep()
    if (currentStep === 2) return renderConfigureStep()
    return renderReviewStep()
  }

  const isLastStep = currentStep === maxStep
  const showBack = currentStep > 1

  const nextDisabled =
    (currentStep === 1 && !isEdit && !canProceedFromUrl) ||
    ((isEdit ? currentStep === 1 : currentStep === 2) && !canProceedFromConfigure)

  return (
    <div className="neo m-3 mb-8 overflow-visible rounded-2xl p-5 sm:m-4 sm:mb-8 sm:p-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-accent">
            {isEdit ? 'Edit Source' : 'Add Source'}
          </h2>
          <p className="mt-1 text-sm text-accent-muted">
            {isEdit
              ? 'Update settings and sync changes to your article feed.'
              : 'Configure a new feed in a few steps.'}
          </p>
        </div>
        <button
          type="button"
          aria-label="Cancel wizard"
          tabIndex={0}
          onClick={onCancel}
          className="neo-sm neo-press neo-focus rounded-xl px-2.5 py-1.5 text-sm text-accent-muted"
        >
          ✕
        </button>
      </div>

      {renderStepIndicator()}
      {renderStepContent()}

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between sm:gap-2">
        <div className="sm:flex">
          {showBack && (
            <button
              type="button"
              aria-label="Previous step"
              tabIndex={0}
              onClick={handleBack}
              className="neo-sm neo-press neo-focus w-full rounded-xl px-4 py-2 text-sm font-medium text-accent sm:w-auto"
            >
              Back
            </button>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <button
            type="button"
            aria-label="Cancel"
            tabIndex={0}
            onClick={onCancel}
            className="neo-sm neo-press neo-focus w-full rounded-xl px-4 py-2 text-sm font-medium text-accent sm:w-auto"
          >
            Cancel
          </button>

          {isLastStep ? (
            <button
              type="button"
              aria-label={isEdit ? 'Save changes' : 'Create source'}
              tabIndex={0}
              onClick={handleSave}
              disabled={isSaving || !canProceedFromConfigure}
              className="neo-sm neo-press neo-focus w-full rounded-xl bg-accent px-4 py-2 text-sm font-medium text-on-accent disabled:opacity-50 sm:w-auto"
            >
              {isSaving
                ? isEdit
                  ? 'Saving...'
                  : 'Fetching articles...'
                : isEdit
                  ? 'Save Changes'
                  : 'Create Source'}
            </button>
          ) : (
            <button
              type="button"
              aria-label="Next step"
              tabIndex={0}
              onClick={handleNext}
              disabled={nextDisabled || isPreviewLoading}
              className="neo-sm neo-press neo-focus w-full rounded-xl bg-accent px-4 py-2 text-sm font-medium text-on-accent disabled:opacity-50 sm:w-auto"
            >
              Continue
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
