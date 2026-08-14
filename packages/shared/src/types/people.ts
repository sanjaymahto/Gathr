export const PEOPLE_SUGGESTION_REASONS = [
  'shared_interests',
  'followed_by_following',
  'active_writer',
] as const

export type PeopleSuggestionReason = (typeof PEOPLE_SUGGESTION_REASONS)[number]

export type PeopleResult = {
  username: string
  name: string | null
  bio: string | null
  avatarUrl: string | null
  followerCount: number
  followingCount: number
  publishedArticleCount: number
  isFollowing: boolean
  /** Present on suggestion results */
  reason?: PeopleSuggestionReason
}

export type PeopleSearchResponse = {
  people: PeopleResult[]
}

export type SuggestedWritersResponse = {
  people: PeopleResult[]
}
