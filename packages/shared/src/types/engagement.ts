export type ArticleClapState = {
  clapCount: number
  viewerClapCount: number
  maxClapsPerUser: number
}

export type ClapArticleRequest = {
  /** Absolute clap count for the viewer (1–10). Omit to increment by 1. */
  count?: number
}

export type ArticleCommentAuthor = {
  id: string
  username: string | null
  name: string | null
  avatarUrl: string | null
}

export type ArticleCommentItem = {
  id: string
  body: string
  parentId: string | null
  createdAt: string
  updatedAt: string
  author: ArticleCommentAuthor
  /** True when the commenter is the article's author. */
  isAuthor: boolean
  likeCount: number
  viewerHasLiked: boolean
  canDelete: boolean
  replies: ArticleCommentItem[]
}

export type ArticleCommentLikeState = {
  commentId: string
  likeCount: number
  viewerHasLiked: boolean
}

export type CreateArticleCommentRequest = {
  body: string
  parentId?: string | null
}

export type UpdateArticleCommentRequest = {
  body: string
}
