export const NotificationType = {
  ARTICLE_CLAP: 'ARTICLE_CLAP',
  ARTICLE_COMMENT: 'ARTICLE_COMMENT',
  COMMENT_REPLY: 'COMMENT_REPLY',
  NEW_FOLLOWER: 'NEW_FOLLOWER',
  FOLLOWED_USER_PUBLISHED: 'FOLLOWED_USER_PUBLISHED',
  NEW_FEED_ARTICLES: 'NEW_FEED_ARTICLES',
} as const

export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType]

export const NOTIFICATION_TYPE_VALUES = Object.values(NotificationType) as [
  NotificationType,
  ...NotificationType[],
]

export type NotificationActor = {
  id: string
  username: string | null
  name: string | null
  avatarUrl: string | null
}

export type NotificationArticleRef = {
  id: string
  title: string
  authorUsername: string | null
}

export type NotificationItem = {
  id: string
  type: NotificationType
  message: string
  readAt: string | null
  createdAt: string
  actor: NotificationActor | null
  article: NotificationArticleRef | null
  commentId: string | null
}

export type NotificationListResponse = {
  items: NotificationItem[]
  nextCursor: string | null
}

export type UnreadCountResponse = {
  count: number
}
