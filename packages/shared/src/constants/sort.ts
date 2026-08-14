import { ArticleSort, FeedMode } from '../types/enums'

export const ARTICLE_SORT_OPTIONS = [
  { value: ArticleSort.IMPORTANCE, label: 'Most relevant' },
  { value: ArticleSort.DATE, label: 'Newest first' },
] as const

export const BOOKMARK_SORT_OPTIONS = [
  { value: ArticleSort.DATE, label: 'Recently saved' },
  { value: ArticleSort.IMPORTANCE, label: 'Most relevant' },
] as const

export const FAVORITE_SORT_OPTIONS = [
  { value: ArticleSort.DATE, label: 'Recently favorited' },
  { value: ArticleSort.IMPORTANCE, label: 'Most relevant' },
] as const

export const FEED_MODE_OPTIONS = [
  { value: FeedMode.FOLLOWING, label: 'Following' },
  { value: FeedMode.FOR_YOU, label: 'For You' },
  { value: FeedMode.UNREAD, label: 'Unread' },
] as const
