export const SourceType = {
  RSS: 'RSS',
  WEBSITE: 'WEBSITE',
  GITHUB: 'GITHUB',
  REDDIT: 'REDDIT',
  HACKER_NEWS: 'HACKER_NEWS',
  ARXIV: 'ARXIV',
  YOUTUBE: 'YOUTUBE',
  NEWSLETTER: 'NEWSLETTER',
  MANUAL: 'MANUAL',
} as const

export type SourceType = (typeof SourceType)[keyof typeof SourceType]

export const SourceStatus = {
  ACTIVE: 'ACTIVE',
  PAUSED: 'PAUSED',
  ERROR: 'ERROR',
} as const

export type SourceStatus = (typeof SourceStatus)[keyof typeof SourceStatus]

export const ExtractionMode = {
  DIRECT: 'DIRECT',
  DIGEST: 'DIGEST',
  LISTING: 'LISTING',
} as const

export type ExtractionMode = (typeof ExtractionMode)[keyof typeof ExtractionMode]

export type ArticleCategory = string

export const ArticleSort = {
  IMPORTANCE: 'importance',
  DATE: 'date',
} as const

export type ArticleSort = (typeof ArticleSort)[keyof typeof ArticleSort]

/** Primary feed modes for the main article list (not bookmarks/favorites). */
export const FeedMode = {
  FOLLOWING: 'following',
  FOR_YOU: 'foryou',
  UNREAD: 'unread',
} as const

export type FeedMode = (typeof FeedMode)[keyof typeof FeedMode]

export const SOURCE_TYPE_VALUES = Object.values(SourceType) as [SourceType, ...SourceType[]]
export const SOURCE_STATUS_VALUES = Object.values(SourceStatus) as [SourceStatus, ...SourceStatus[]]
export const EXTRACTION_MODE_VALUES = Object.values(ExtractionMode) as [
  ExtractionMode,
  ...ExtractionMode[],
]
export const ARTICLE_SORT_VALUES = Object.values(ArticleSort) as [ArticleSort, ...ArticleSort[]]
export const FEED_MODE_VALUES = Object.values(FeedMode) as [FeedMode, ...FeedMode[]]

/** Outcome of probing whether a pasted URL can yield real articles */
export const SourceValidationCode = {
  OK: 'OK',
  INVALID_URL: 'INVALID_URL',
  BLOCKED: 'BLOCKED',
  NO_FEED: 'NO_FEED',
  /** Site has no discoverable RSS; listing scrape alone is not enough (market-aligned) */
  NEEDS_RSS: 'NEEDS_RSS',
  EMPTY_FEED: 'EMPTY_FEED',
  NO_ARTICLES: 'NO_ARTICLES',
  JUNK_ONLY: 'JUNK_ONLY',
} as const

export type SourceValidationCode =
  (typeof SourceValidationCode)[keyof typeof SourceValidationCode]

export const SOURCE_VALIDATION_CODE_VALUES = Object.values(SourceValidationCode) as [
  SourceValidationCode,
  ...SourceValidationCode[],
]
