export const formatDate = (value: string | null) => {
  if (!value) return 'Unknown date'

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

/** Medium-style relative time: "Just now", "5m ago", "3d ago", or a short date. */
export const formatRelativeTime = (value: string | null) => {
  if (!value) return ''

  const date = new Date(value)
  const seconds = Math.round((Date.now() - date.getTime()) / 1000)

  if (seconds < 45) return 'Just now'
  if (seconds < 3600) return `${Math.max(1, Math.floor(seconds / 60))}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  if (seconds < 86400 * 7) return `${Math.floor(seconds / 86400)}d ago`

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export const formatCompactCount = (value: number) => {
  if (value < 1000) return String(value)

  return new Intl.NumberFormat('en', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value)
}

export const getArticleDescription = (article: {
  summary: { summary: string } | null
  excerpt: string | null
}): string | null => {
  const summary = article.summary?.summary?.trim()
  if (summary) return summary

  const excerpt = article.excerpt?.trim()
  if (excerpt) return excerpt

  return null
}

export const getArticleCardDate = (
  article: {
    publishedAt: string | null
    updatedAt: string | null
    savedAt: string | null
    favoriteAt: string | null
  },
  showSavedOnly: boolean,
  showFavoritesOnly = false,
): { label: string; value: string | null } => {
  if (showSavedOnly && article.savedAt) {
    return { label: 'Saved', value: article.savedAt }
  }

  if (showFavoritesOnly && article.favoriteAt) {
    return { label: 'Favourited', value: article.favoriteAt }
  }

  if (article.publishedAt) {
    return { label: 'Published', value: article.publishedAt }
  }

  if (article.updatedAt) {
    return { label: 'Updated', value: article.updatedAt }
  }

  if (article.savedAt) {
    return { label: 'Saved', value: article.savedAt }
  }

  return { label: 'Updated', value: null }
}

export const formatScore = (score: number) => `${Math.round(score * 100)}`

export const cn = (...classes: (string | false | undefined)[]) =>
  classes.filter(Boolean).join(' ')
