export const DEFAULT_CATEGORY_DEFINITIONS = [
  { slug: 'AI', label: 'AI' },
  { slug: 'FRONTEND', label: 'Frontend' },
  { slug: 'BACKEND', label: 'Backend' },
  { slug: 'ARCHITECTURE', label: 'Architecture' },
  { slug: 'SYSTEM_DESIGN', label: 'System Design' },
  { slug: 'STARTUPS', label: 'Startups' },
  { slug: 'PAPERS', label: 'Papers' },
  { slug: 'GENERAL', label: 'General' },
] as const

export type DefaultCategorySlug = (typeof DEFAULT_CATEGORY_DEFINITIONS)[number]['slug']

export const DEFAULT_CATEGORY_SLUGS = DEFAULT_CATEGORY_DEFINITIONS.map(
  (category) => category.slug,
) as DefaultCategorySlug[]

export const FETCH_FREQUENCY_OPTIONS = [
  { value: 15, label: 'Every 15 minutes' },
  { value: 30, label: 'Every 30 minutes' },
  { value: 60, label: 'Every hour' },
  { value: 360, label: 'Every 6 hours' },
  { value: 1440, label: 'Daily' },
]

export const ARTICLE_TTL_OPTIONS = [
  { value: 0, label: 'Keep forever' },
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
  { value: 180, label: '6 months' },
  { value: 365, label: '1 year' },
] as const

export const ARTICLE_TTL_VALUES = ARTICLE_TTL_OPTIONS.map((option) => option.value)
