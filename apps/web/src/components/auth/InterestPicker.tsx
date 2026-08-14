import { useMemo, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import {
  INTEREST_TOPIC_DEFINITIONS,
  MAX_INTERESTS,
  interestLabelFromSlug,
  slugifyInterest,
} from '@gathr/shared'
import { cn } from '../../lib/utils'

type InterestPickerProps = {
  selected: string[]
  onChange: (next: string[]) => void
  minRequired?: number
}

export const InterestPicker = ({
  selected,
  onChange,
  minRequired = 3,
}: InterestPickerProps) => {
  const [query, setQuery] = useState('')
  const [customTopic, setCustomTopic] = useState('')
  const [addError, setAddError] = useState<string | null>(null)

  const catalogSlugs = useMemo(
    () => new Set<string>(INTEREST_TOPIC_DEFINITIONS.map((topic) => topic.slug)),
    [],
  )

  const customSelected = useMemo(
    () =>
      selected
        .filter((slug) => !catalogSlugs.has(slug))
        .map((slug) => ({ slug, label: interestLabelFromSlug(slug) })),
    [catalogSlugs, selected],
  )

  const filteredTopics = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return INTEREST_TOPIC_DEFINITIONS

    return INTEREST_TOPIC_DEFINITIONS.filter(
      (topic) =>
        topic.label.toLowerCase().includes(normalizedQuery) ||
        topic.slug.toLowerCase().includes(normalizedQuery.replace(/\s+/g, '_')),
    )
  }, [query])

  const handleToggle = (slug: string) => {
    setAddError(null)

    if (selected.includes(slug)) {
      onChange(selected.filter((value) => value !== slug))
      return
    }

    if (selected.length >= MAX_INTERESTS) {
      setAddError(`You can select up to ${MAX_INTERESTS} topics`)
      return
    }

    onChange([...selected, slug])
  }

  const handleAddCustom = (event?: FormEvent) => {
    event?.preventDefault()
    setAddError(null)

    const label = customTopic.trim()
    if (!label) {
      setAddError('Enter a topic name')
      return
    }

    const slug = slugifyInterest(label)
    if (!slug || slug.length < 2) {
      setAddError('Topic must include letters or numbers')
      return
    }

    if (selected.includes(slug)) {
      setAddError('That topic is already selected')
      return
    }

    if (selected.length >= MAX_INTERESTS) {
      setAddError(`You can select up to ${MAX_INTERESTS} topics`)
      return
    }

    onChange([...selected, slug])
    setCustomTopic('')
  }

  const handleCustomKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      handleAddCustom()
    }
  }

  const topicChipClass = (isSelected: boolean) =>
    cn(
      'neo-press neo-focus rounded-full px-4 py-2 text-sm transition-[box-shadow,background-color,color] duration-150',
      isSelected
        ? 'neo-sm bg-accent font-semibold text-on-accent'
        : 'neo-sm text-accent',
    )

  return (
    <div className="space-y-4">
      <label className="block space-y-1.5">
        <span className="sr-only">Search topics</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search topics"
          aria-label="Search topics"
          className="neo-inset neo-focus w-full rounded-xl px-3 py-2.5 text-sm outline-none"
        />
      </label>

      <div className="neo-inset max-h-72 overflow-y-auto rounded-2xl p-3 sm:max-h-96">
        <div className="flex flex-wrap gap-2">
          {customSelected.map((topic) => {
            const isSelected = selected.includes(topic.slug)

            return (
              <button
                key={topic.slug}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Interest: ${topic.label}`}
                tabIndex={0}
                onClick={() => handleToggle(topic.slug)}
                className={topicChipClass(isSelected)}
              >
                {topic.label}
              </button>
            )
          })}

          {filteredTopics.map((topic) => {
            const isSelected = selected.includes(topic.slug)

            return (
              <button
                key={topic.slug}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Interest: ${topic.label}`}
                tabIndex={0}
                onClick={() => handleToggle(topic.slug)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    handleToggle(topic.slug)
                  }
                }}
                className={topicChipClass(isSelected)}
              >
                {topic.label}
              </button>
            )
          })}
        </div>

        {filteredTopics.length === 0 && customSelected.length === 0 && (
          <p className="py-6 text-center text-sm text-accent-muted">
            No topics match “{query.trim()}”. Add it as a custom topic below.
          </p>
        )}
      </div>

      <form onSubmit={handleAddCustom} className="flex flex-col gap-2 sm:flex-row">
        <label className="block flex-1 space-y-1.5">
          <span className="sr-only">Add a custom topic</span>
          <input
            type="text"
            value={customTopic}
            onChange={(event) => setCustomTopic(event.target.value)}
            onKeyDown={handleCustomKeyDown}
            placeholder="Add your own topic"
            maxLength={40}
            aria-label="Add a custom topic"
            className="neo-inset neo-focus w-full rounded-xl px-3 py-2.5 text-sm outline-none"
          />
        </label>
        <button
          type="submit"
          className="neo-sm neo-press neo-focus rounded-xl px-3 py-2 text-xs font-medium text-accent"
        >
          Add topic
        </button>
      </form>

      {addError && (
        <p className="text-sm text-danger-text" role="alert">
          {addError}
        </p>
      )}

      <p className="text-sm text-accent-muted">
        Select at least {minRequired} topics
        {selected.length > 0 ? ` · ${selected.length} selected` : ''}
        {` · up to ${MAX_INTERESTS}`}
      </p>
    </div>
  )
}
