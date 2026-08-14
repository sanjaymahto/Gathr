import { ARTICLE_TTL_OPTIONS, SourceStatus, SourceType } from '@gathr/shared'

export const getArticleTtlLabel = (articleTtlDays: number | null) =>
  ARTICLE_TTL_OPTIONS.find((option) => option.value === (articleTtlDays ?? 0))?.label ??
  'Keep forever'

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  RSS: 'RSS Feed',
  WEBSITE: 'Website',
  GITHUB: 'GitHub',
  REDDIT: 'Reddit',
  HACKER_NEWS: 'Hacker News',
  ARXIV: 'arXiv',
  YOUTUBE: 'YouTube',
  NEWSLETTER: 'Newsletter',
  MANUAL: 'Manual',
}

export const SOURCE_STATUS_LABELS: Record<SourceStatus, string> = {
  ACTIVE: 'Active',
  PAUSED: 'Paused',
  ERROR: 'Error',
}

export const SOURCE_STATUS_STYLES: Record<SourceStatus, string> = {
  ACTIVE: 'neo-pill text-emerald-700 dark:text-emerald-300',
  PAUSED: 'neo-pill text-amber-700 dark:text-amber-300',
  ERROR: 'neo-pill text-danger-text',
}
