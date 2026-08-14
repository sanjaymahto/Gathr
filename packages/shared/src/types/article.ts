import type { ArticleCategory, ArticleSort, FeedMode, SourceType } from './enums'

export type ArticleSummaryDto = {
  summary: string
  whyItMatters: string
}

export type ArticleSourceDto = {
  id: string
  name: string
  type: SourceType
}

/** Other coverage of the same story (same cluster). */
export type RelatedStoryArticle = {
  id: string
  title: string
  url: string
  importanceScore: number
  source: ArticleSourceDto
}

export type ArticleWithRelations = {
  id: string
  title: string
  url: string
  canonicalUrl: string | null
  storyGroupId: string | null
  excerpt: string | null
  /** Cover from RSS/OG metadata when available; null falls back to Unsplash on the client. */
  coverImage: string | null
  /** When the article was ingested into the user's feed. */
  createdAt: string
  publishedAt: string | null
  updatedAt: string | null
  author: string | null
  /** Public profile username when this is a published My Space article */
  profileUsername: string | null
  /** Public profile avatar when this is a published My Space article */
  profileAvatarUrl: string | null
  category: ArticleCategory
  tags: string[]
  importanceScore: number
  isSaved: boolean
  isFavorite: boolean
  isRead: boolean
  /** True once the user has opened the article in the reader. */
  isOpened: boolean
  readProgress: number
  savedAt: string | null
  favoriteAt: string | null
  note: string | null
  /** Total comments/responses (published writer articles; 0 for feed/RSS items). */
  commentCount: number
  source: ArticleSourceDto
  summary: ArticleSummaryDto | null
  /** Number of articles in this story cluster (1 = no duplicates). */
  clusterSize?: number
  /** Other sources covering the same story (excludes the representative). */
  relatedArticles?: RelatedStoryArticle[]
}

export type ArticleDetail = ArticleWithRelations & {
  content: string | null
}

export type GetArticlesQuery = {
  category?: ArticleCategory
  saved?: boolean
  favorite?: boolean
  unread?: boolean
  /** Main feed mode: following (chrono), foryou (ranked + interests), unread */
  feed?: FeedMode
  /** Collapse same-story articles (default true on main feed). */
  grouped?: boolean
  sourceId?: string
  sort?: ArticleSort
  q?: string
  page?: number
  limit?: number
}

export type BookmarkUrlRequest = {
  url: string
  category?: ArticleCategory
}

export type BookmarkUrlResponse = {
  articleId: string
  saved: boolean
  isNew: boolean
}

export type MarkReadRequest = {
  read: boolean
}

export type UpdateBookmarkNoteRequest = {
  note: string | null
}

export type UpdateBookmarkNoteResponse = {
  articleId: string
  note: string | null
}

export type UpdateReadProgressRequest = {
  progress: number
}

export type UpdateReadProgressResponse = {
  articleId: string
  readProgress: number
  isRead: boolean
}

export type NormalizedArticle = {
  title: string
  url: string
  canonicalUrl?: string
  content?: string
  excerpt?: string
  coverImage?: string
  publishedAt?: Date
  author?: string
  category?: ArticleCategory
  tags?: string[]
  popularityScore?: number
}
