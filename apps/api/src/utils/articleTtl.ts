export const normalizeArticleTtlDays = (value?: number | null): number | null => {
  if (value === undefined || value === null || value === 0) return null
  return value
}

export const getArticleTtlCutoff = (articleTtlDays: number): Date =>
  new Date(Date.now() - articleTtlDays * 24 * 60 * 60 * 1000)
