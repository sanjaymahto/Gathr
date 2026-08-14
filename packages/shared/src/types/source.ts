import type {
  ArticleCategory,
  ExtractionMode,
  SourceStatus,
  SourceType,
  SourceValidationCode,
} from './enums'

export type SourceResponse = {
  id: string
  name: string
  type: SourceType
  url: string
  rssUrl: string | null
  category: ArticleCategory | null
  fetchFrequency: number
  articleTtlDays: number | null
  extractionMode: ExtractionMode
  status: SourceStatus
  /** 0 = normal, 1 = boosted in For You */
  boost: number
  consecutiveFailures: number
  lastError: string | null
  lastFetchedAt: string | null
  articleCount: number
  createdAt: string
  /** True when this source id is in the user's mutedSourceIds */
  isMuted?: boolean
}

export type CreateSourceRequest = {
  name: string
  type: SourceType
  url: string
  rssUrl?: string
  category?: ArticleCategory
  fetchFrequency?: number
  articleTtlDays?: number | null
  extractionMode?: ExtractionMode
}

export type UpdateSourceRequest = {
  name?: string
  category?: ArticleCategory
  fetchFrequency?: number
  articleTtlDays?: number | null
  status?: SourceStatus
  extractionMode?: ExtractionMode
  /** 0 = normal, 1 = boosted */
  boost?: number
}

export type PreviewArticle = {
  title: string
  url: string
  publishedAt: string | null
  excerpt: string | null
}

export type SourcePreviewResponse = {
  detectedType: SourceType
  name: string
  url: string
  rssUrl: string | null
  extractionMode: ExtractionMode
  suggestedCategory: ArticleCategory
  isValid: boolean
  /** Machine-readable reason for isValid / failure */
  validationCode: SourceValidationCode
  validationMessage: string | null
  previewArticles: PreviewArticle[]
}

export type PreviewSourceRequest = {
  url: string
}
