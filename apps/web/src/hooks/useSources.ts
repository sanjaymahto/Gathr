import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  type ApiSuccessResponse,
  type ArticleCategory,
  type CreateSourceRequest,
  type SourcePreviewResponse,
  type SourceResponse,
  type UpdateSourceRequest,
  type UserPreferencesResponse,
  SourceStatus,
} from '@gathr/shared'
import { apiClient } from '../api/client'
import { articleKeys } from './useArticles'

export const sourceKeys = {
  all: ['sources'] as const,
}

export const filterSourcesForCategory = (
  sources: SourceResponse[],
  category: ArticleCategory | 'ALL',
): SourceResponse[] => {
  const filtered =
    category === 'ALL'
      ? sources
      : sources.filter((source) => source.category === category)

  return [...filtered].sort((a, b) => a.name.localeCompare(b.name))
}

const invalidateSourceAndArticles = (
  queryClient: ReturnType<typeof useQueryClient>,
) => {
  queryClient.invalidateQueries({ queryKey: sourceKeys.all })
  queryClient.invalidateQueries({ queryKey: articleKeys.all })
}

export const useSources = () => {
  return useQuery({
    queryKey: sourceKeys.all,
    queryFn: async () => {
      const response = await apiClient<ApiSuccessResponse<SourceResponse[]>>('/sources')
      return response.data
    },
  })
}

export const usePreviewSource = () => {
  return useMutation({
    mutationFn: async (url: string) => {
      const response = await apiClient<ApiSuccessResponse<SourcePreviewResponse>>(
        '/sources/preview',
        {
          method: 'POST',
          body: JSON.stringify({ url }),
        },
      )
      return response.data
    },
  })
}

export const useCreateSource = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateSourceRequest) => {
      const response = await apiClient<ApiSuccessResponse<SourceResponse>>('/sources', {
        method: 'POST',
        body: JSON.stringify(input),
      })
      return response.data
    },
    onSuccess: () => {
      invalidateSourceAndArticles(queryClient)
    },
  })
}

export const useUpdateSource = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: UpdateSourceRequest }) => {
      const response = await apiClient<ApiSuccessResponse<SourceResponse>>(
        `/sources/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(input),
        },
      )
      return response.data
    },
    onSuccess: () => {
      invalidateSourceAndArticles(queryClient)
    },
  })
}

export const useDeleteSource = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient(`/sources/${id}`, { method: 'DELETE' })
      return id
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: sourceKeys.all })

      const previousSources = queryClient.getQueryData<SourceResponse[]>(sourceKeys.all)

      if (previousSources) {
        queryClient.setQueryData(
          sourceKeys.all,
          previousSources.filter((source) => source.id !== id),
        )
      }

      return { previousSources }
    },
    onError: (_error, _id, context) => {
      if (context?.previousSources) {
        queryClient.setQueryData(sourceKeys.all, context.previousSources)
      }
    },
    onSettled: () => {
      invalidateSourceAndArticles(queryClient)
    },
  })
}

export const useDeleteSources = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(ids.map((id) => apiClient(`/sources/${id}`, { method: 'DELETE' })))
      return ids
    },
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: sourceKeys.all })

      const previousSources = queryClient.getQueryData<SourceResponse[]>(sourceKeys.all)
      const idSet = new Set(ids)

      if (previousSources) {
        queryClient.setQueryData(
          sourceKeys.all,
          previousSources.filter((source) => !idSet.has(source.id)),
        )
      }

      return { previousSources }
    },
    onError: (_error, _ids, context) => {
      if (context?.previousSources) {
        queryClient.setQueryData(sourceKeys.all, context.previousSources)
      }
    },
    onSettled: () => {
      invalidateSourceAndArticles(queryClient)
    },
  })
}

export const useRefreshSource = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await apiClient<ApiSuccessResponse<SourceResponse>>(
        `/sources/${id}/refresh`,
        { method: 'POST' },
      )
      return response.data
    },
    onSuccess: () => {
      invalidateSourceAndArticles(queryClient)
    },
  })
}

export const useToggleSourceBoost = () => {
  const queryClient = useQueryClient()
  const updateSource = useUpdateSource()

  return useMutation({
    mutationFn: async (source: SourceResponse) => {
      const nextBoost = source.boost > 0 ? 0 : 1
      return updateSource.mutateAsync({ id: source.id, input: { boost: nextBoost } })
    },
    onSuccess: () => {
      invalidateSourceAndArticles(queryClient)
    },
  })
}

export const useToggleSourceMute = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (source: SourceResponse) => {
      const preferences = await apiClient<ApiSuccessResponse<UserPreferencesResponse>>(
        '/users/me/preferences',
      )

      const current = preferences.data.mutedSourceIds ?? []
      const mutedSourceIds = source.isMuted
        ? current.filter((id) => id !== source.id)
        : [...new Set([...current, source.id])]

      await apiClient('/users/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ mutedSourceIds }),
      })

      return { sourceId: source.id, muted: !source.isMuted }
    },
    onSuccess: () => {
      invalidateSourceAndArticles(queryClient)
    },
  })
}

export const useReactivateSource = () => {
  const updateSource = useUpdateSource()

  return useMutation({
    mutationFn: async (source: SourceResponse) => {
      return updateSource.mutateAsync({
        id: source.id,
        input: { status: SourceStatus.ACTIVE },
      })
    },
  })
}
