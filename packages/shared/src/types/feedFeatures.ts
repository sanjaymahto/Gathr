import type { ArticleWithRelations } from './article'

export type DigestArticle = Pick<
  ArticleWithRelations,
  | 'id'
  | 'title'
  | 'url'
  | 'excerpt'
  | 'coverImage'
  | 'publishedAt'
  | 'category'
  | 'importanceScore'
  | 'source'
  | 'summary'
  | 'isOpened'
  | 'isRead'
>

export type DailyDigestResponse = {
  date: string
  generatedAt: string
  articles: DigestArticle[]
}

export type UserEventType =
  | 'ARTICLE_OPENED'
  | 'ARTICLE_PROGRESS'
  | 'ARTICLE_SAVED'
  | 'ARTICLE_UNSAVED'
  | 'ARTICLE_FAVORITED'
  | 'ARTICLE_UNFAVORITED'
  | 'SEARCH'
  | 'SOURCE_ADDED'

export type TrackEventRequest = {
  type: UserEventType
  articleId?: string
  sourceId?: string
  category?: string
  metadata?: Record<string, unknown>
}

export type BehaviorProfileResponse = {
  topSources: Array<{ sourceId: string; score: number }>
  topCategories: Array<{ category: string; score: number }>
  activeHours: number[]
  eventCount: number
  updatedAt: string | null
}
