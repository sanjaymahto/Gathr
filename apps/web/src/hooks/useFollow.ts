import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  ApiSuccessResponse,
  FollowStateResponse,
  FollowingUser,
  PublicArticleDetail,
  PublicProfileResponse,
} from '@gathr/shared'
import { apiClient } from '../api/client'
import { articleKeys } from './useArticles'
import { peopleKeys } from './usePeople'
import { publicProfileKeys } from './usePublicProfile'

export const followKeys = {
  all: ['following'] as const,
  list: () => ['following', 'list'] as const,
}

const invalidatePeopleQueries = (queryClient: ReturnType<typeof useQueryClient>) => {
  void queryClient.invalidateQueries({ queryKey: peopleKeys.all })
}

export const useFollowingUsers = () => {
  return useQuery({
    queryKey: followKeys.list(),
    queryFn: async () => {
      const response = await apiClient<ApiSuccessResponse<FollowingUser[]>>(
        '/users/me/following',
      )
      return response.data
    },
  })
}

const patchProfileFollowState = (
  current: unknown,
  data: FollowStateResponse,
): unknown => {
  if (!current || typeof current !== 'object') return current
  const record = current as PublicProfileResponse
  if (!record.profile || record.profile.username !== data.username) return current
  return {
    ...record,
    profile: {
      ...record.profile,
      isFollowing: data.isFollowing,
      followerCount: data.followerCount,
      followingCount: data.followingCount,
    },
  }
}

const patchArticleFollowState = (
  current: unknown,
  data: FollowStateResponse,
): unknown => {
  if (!current || typeof current !== 'object') return current
  const record = current as PublicArticleDetail
  if (!record.authorProfile || record.authorProfile.username !== data.username) {
    return current
  }
  return {
    ...record,
    authorProfile: {
      ...record.authorProfile,
      isFollowing: data.isFollowing,
      followerCount: data.followerCount,
      followingCount: data.followingCount,
    },
  }
}

export const useFollowUser = (username: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient<ApiSuccessResponse<FollowStateResponse>>(
        `/profiles/${username}/follow`,
        { method: 'POST' },
      )
      return response.data
    },
    onSuccess: (data) => {
      queryClient.setQueryData(publicProfileKeys.profile(username), (current) =>
        patchProfileFollowState(current, data),
      )
      queryClient.setQueriesData(
        { queryKey: [...publicProfileKeys.all, username, 'article'] },
        (current) => patchArticleFollowState(current, data),
      )
      void queryClient.invalidateQueries({ queryKey: followKeys.list() })
      void queryClient.invalidateQueries({ queryKey: publicProfileKeys.profile(username) })
      void queryClient.invalidateQueries({ queryKey: articleKeys.all })
      invalidatePeopleQueries(queryClient)
    },
  })
}

export const useUnfollowUser = (username: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient<ApiSuccessResponse<FollowStateResponse>>(
        `/profiles/${username}/follow`,
        { method: 'DELETE' },
      )
      return response.data
    },
    onSuccess: (data) => {
      queryClient.setQueryData(publicProfileKeys.profile(username), (current) =>
        patchProfileFollowState(current, data),
      )
      queryClient.setQueriesData(
        { queryKey: [...publicProfileKeys.all, username, 'article'] },
        (current) => patchArticleFollowState(current, data),
      )
      void queryClient.invalidateQueries({ queryKey: followKeys.list() })
      void queryClient.invalidateQueries({ queryKey: publicProfileKeys.profile(username) })
      void queryClient.invalidateQueries({ queryKey: articleKeys.all })
      invalidatePeopleQueries(queryClient)
    },
  })
}
