import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  ApiSuccessResponse,
  CreateMySpaceArticleRequest,
  MySpaceArticleDetail,
  MySpaceArticleListItem,
  UpdateMySpaceArticleRequest,
} from '@gathr/shared'
import { apiClient } from '../api/client'
import { publicProfileKeys } from './usePublicProfile'

export const mySpaceKeys = {
  all: ['my-space'] as const,
  list: () => ['my-space', 'list'] as const,
  detail: (id: string) => ['my-space', 'detail', id] as const,
}

export const useMySpaceArticles = () => {
  return useQuery({
    queryKey: mySpaceKeys.list(),
    queryFn: async () => {
      const response = await apiClient<ApiSuccessResponse<MySpaceArticleListItem[]>>('/my-space')
      return response.data
    },
  })
}

export const useMySpaceArticle = (id: string | undefined) => {
  return useQuery({
    queryKey: mySpaceKeys.detail(id ?? ''),
    enabled: Boolean(id),
    queryFn: async () => {
      const response = await apiClient<ApiSuccessResponse<MySpaceArticleDetail>>(
        `/my-space/${id}`,
      )
      return response.data
    },
  })
}

export const useCreateMySpaceArticle = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateMySpaceArticleRequest) => {
      const response = await apiClient<ApiSuccessResponse<MySpaceArticleDetail>>('/my-space', {
        method: 'POST',
        body: JSON.stringify(input),
      })
      return response.data
    },
    onSuccess: (article) => {
      void queryClient.invalidateQueries({ queryKey: mySpaceKeys.list() })
      queryClient.setQueryData(mySpaceKeys.detail(article.id), article)
    },
  })
}

export const useUpdateMySpaceArticle = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      id,
      ...input
    }: UpdateMySpaceArticleRequest & { id: string }) => {
      const response = await apiClient<ApiSuccessResponse<MySpaceArticleDetail>>(
        `/my-space/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(input),
        },
      )
      return response.data
    },
    onSuccess: (article) => {
      void queryClient.invalidateQueries({ queryKey: mySpaceKeys.list() })
      queryClient.setQueryData(mySpaceKeys.detail(article.id), article)
    },
  })
}

export const usePublishMySpaceArticle = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await apiClient<ApiSuccessResponse<MySpaceArticleDetail>>(
        `/my-space/${id}/publish`,
        { method: 'POST' },
      )
      return response.data
    },
    onSuccess: (article) => {
      void queryClient.invalidateQueries({ queryKey: mySpaceKeys.list() })
      void queryClient.invalidateQueries({ queryKey: publicProfileKeys.all })
      queryClient.setQueryData(mySpaceKeys.detail(article.id), article)
    },
  })
}

export const useUnpublishMySpaceArticle = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await apiClient<ApiSuccessResponse<MySpaceArticleDetail>>(
        `/my-space/${id}/unpublish`,
        { method: 'POST' },
      )
      return response.data
    },
    onSuccess: (article) => {
      void queryClient.invalidateQueries({ queryKey: mySpaceKeys.list() })
      void queryClient.invalidateQueries({ queryKey: publicProfileKeys.all })
      queryClient.setQueryData(mySpaceKeys.detail(article.id), article)
    },
  })
}

export const useDeleteMySpaceArticle = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await apiClient<ApiSuccessResponse<{ deleted: boolean; articleId: string }>>(
        `/my-space/${id}`,
        { method: 'DELETE' },
      )
      return response.data
    },
    onMutate: async (id) => {
      // Stop any in-flight detail fetch so it can't land as a 404 after delete.
      await queryClient.cancelQueries({ queryKey: mySpaceKeys.detail(id) })
    },
    onSuccess: (_result, id) => {
      queryClient.setQueryData<MySpaceArticleListItem[]>(mySpaceKeys.list(), (old) =>
        old?.filter((article) => article.id !== id),
      )
      void queryClient.invalidateQueries({ queryKey: mySpaceKeys.list() })
      void queryClient.invalidateQueries({ queryKey: publicProfileKeys.all })
      // Removing an *active* detail query remounts it and refetches → 404 while the
      // article page is still mounted. Clear after navigation unmounts the observer.
      window.setTimeout(() => {
        queryClient.removeQueries({ queryKey: mySpaceKeys.detail(id) })
      }, 50)
    },
  })
}
