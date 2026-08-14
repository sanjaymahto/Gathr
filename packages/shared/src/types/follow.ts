export type FollowingUser = {
  username: string
  name: string | null
  bio: string | null
  avatarUrl: string | null
  followerCount: number
  followingCount: number
  publishedArticleCount: number
  isFollowing: boolean
}

export type FollowStateResponse = {
  username: string
  isFollowing: boolean
  followerCount: number
  followingCount: number
}
