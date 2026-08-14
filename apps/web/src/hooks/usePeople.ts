import { useQuery } from '@tanstack/react-query'
import {
  MIN_PEOPLE_SEARCH_QUERY_LENGTH,
  type ApiSuccessResponse,
  type PeopleSearchResponse,
  type SuggestedWritersResponse,
} from '@gathr/shared'
import { apiClient } from '../api/client'

export const peopleKeys = {
  all: ['people'] as const,
  search: (q: string) => ['people', 'search', q] as const,
  suggestions: () => ['people', 'suggestions'] as const,
}

export const usePeopleSearch = (query: string) => {
  const q = query.trim()
  const enabled = q.length >= MIN_PEOPLE_SEARCH_QUERY_LENGTH

  return useQuery({
    queryKey: peopleKeys.search(q),
    enabled,
    queryFn: async () => {
      const params = new URLSearchParams({ q })
      const response = await apiClient<ApiSuccessResponse<PeopleSearchResponse>>(
        `/people/search?${params.toString()}`,
      )
      return response.data
    },
  })
}

export const useSuggestedWriters = () => {
  return useQuery({
    queryKey: peopleKeys.suggestions(),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const response = await apiClient<ApiSuccessResponse<SuggestedWritersResponse>>(
        '/people/suggestions',
      )
      return response.data
    },
  })
}
