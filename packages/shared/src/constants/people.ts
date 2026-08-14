import type { PeopleSuggestionReason } from '../types/people'

export const MIN_PEOPLE_SEARCH_QUERY_LENGTH = 2
export const DEFAULT_PEOPLE_SEARCH_LIMIT = 8
export const MAX_PEOPLE_SEARCH_LIMIT = 20
export const DEFAULT_SUGGESTED_WRITERS_LIMIT = 8
export const MAX_SUGGESTED_WRITERS_LIMIT = 20

export const PEOPLE_SUGGESTION_REASON_LABELS: Record<PeopleSuggestionReason, string> = {
  shared_interests: 'Shares your interests',
  followed_by_following: 'Followed by people you follow',
  active_writer: 'Active writer',
}
