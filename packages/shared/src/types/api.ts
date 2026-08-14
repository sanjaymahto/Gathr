export type ApiMeta = {
  total?: number
  page?: number
  limit?: number
}

export type ApiSuccessResponse<T> = {
  data: T
  meta?: ApiMeta
}

export type ApiErrorResponse = {
  error: {
    code: string
    message: string
    details?: unknown
  }
}

export type SaveArticleResponse = {
  saved: boolean
  articleId: string
}

export type FavoriteArticleResponse = {
  favorite: boolean
  articleId: string
}

export type MarkReadResponse = {
  articleId: string
  read: boolean
  readProgress: number
}

export type MarkOpenedResponse = {
  articleId: string
  isOpened: boolean
}

export type HealthResponse = {
  status: 'ok' | 'degraded'
  db: 'connected' | 'disconnected'
  redis: 'connected' | 'disconnected'
}
