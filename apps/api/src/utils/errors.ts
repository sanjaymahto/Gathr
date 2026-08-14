export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode = 400,
    public details?: unknown,
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export const normalizeUrl = (url: string): string => {
  try {
    const parsed = new URL(url)
    parsed.hash = ''
    ;['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach((param) => {
      parsed.searchParams.delete(param)
    })
    let normalized = parsed.toString()
    if (normalized.endsWith('/')) {
      normalized = normalized.slice(0, -1)
    }
    return normalized
  } catch {
    return url
  }
}

export const levenshteinSimilarity = (a: string, b: string): number => {
  const s1 = a.toLowerCase()
  const s2 = b.toLowerCase()

  if (s1 === s2) return 1
  if (!s1.length || !s2.length) return 0

  const matrix: number[][] = Array.from({ length: s1.length + 1 }, () =>
    Array(s2.length + 1).fill(0),
  )

  for (let i = 0; i <= s1.length; i++) matrix[i][0] = i
  for (let j = 0; j <= s2.length; j++) matrix[0][j] = j

  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      )
    }
  }

  const distance = matrix[s1.length][s2.length]
  const maxLen = Math.max(s1.length, s2.length)
  return 1 - distance / maxLen
}
