import type { ArticleCategory } from './enums'

export type MySpaceArticleStatus = 'draft' | 'published'

export type MySpaceArticleListItem = {
  id: string
  title: string
  excerpt: string | null
  coverImage: string | null
  category: ArticleCategory
  status: MySpaceArticleStatus
  updatedAt: string
  publishedAt: string | null
}

export type MySpaceArticleDetail = MySpaceArticleListItem & {
  content: string
}

export type CreateMySpaceArticleRequest = {
  title: string
  content: string
  category?: ArticleCategory
  coverImage?: string | null
}

export type UpdateMySpaceArticleRequest = {
  title?: string
  content?: string
  category?: ArticleCategory
  coverImage?: string | null
}
