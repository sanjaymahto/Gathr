import type { ArticleCategory } from './enums'

export type PublicProfile = {
  username: string
  name: string | null
  bio: string | null
  avatarUrl: string | null
  publishedArticleCount: number
  followerCount: number
  followingCount: number
  isFollowing: boolean
}

export type PublicArticleListItem = {
  id: string
  title: string
  excerpt: string | null
  coverImage: string | null
  category: ArticleCategory
  publishedAt: string
  author: string | null
  isSaved: boolean
  isFavorite: boolean
  clapCount: number
  commentCount: number
}

export type PublicArticleDetail = PublicArticleListItem & {
  content: string
  updatedAt: string
  viewerClapCount: number
  authorProfile: PublicProfile
}

export type PublicProfileResponse = {
  profile: PublicProfile
  articles: PublicArticleListItem[]
}
