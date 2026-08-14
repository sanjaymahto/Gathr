import { useQuery } from '@tanstack/react-query'
import type {
  ApiSuccessResponse,
  PublicArticleDetail,
  PublicProfileResponse,
} from '@gathr/shared'
import { apiClient } from '../api/client'

export const publicProfileKeys = {
  all: ['public-profile'] as const,
  profile: (username: string) => ['public-profile', username] as const,
  article: (username: string, id: string) =>
    ['public-profile', username, 'article', id] as const,
}

export const usePublicProfile = (username: string | undefined) => {
  return useQuery({
    queryKey: publicProfileKeys.profile(username ?? ''),
    enabled: Boolean(username),
    queryFn: async () => {
      const response = await apiClient<ApiSuccessResponse<PublicProfileResponse>>(
        `/profiles/${username}`,
      )
      return response.data
    },
  })
}

export const usePublicArticle = (username: string | undefined, id: string | undefined) => {
  return useQuery({
    queryKey: publicProfileKeys.article(username ?? '', id ?? ''),
    enabled: Boolean(username && id),
    queryFn: async () => {
      const response = await apiClient<ApiSuccessResponse<PublicArticleDetail>>(
        `/profiles/${username}/articles/${id}`,
      )
      return response.data
    },
  })
}
