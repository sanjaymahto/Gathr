/** How long a freshly ingested article stays eligible for the "New" pill. */
export const NEW_ARTICLE_MAX_AGE_MS = 48 * 60 * 60 * 1000

export const isArticleNew = (article: {
  createdAt: string
  isOpened: boolean
}): boolean => {
  if (article.isOpened) return false

  const createdAtMs = new Date(article.createdAt).getTime()
  if (Number.isNaN(createdAtMs)) return false

  return Date.now() - createdAtMs < NEW_ARTICLE_MAX_AGE_MS
}
