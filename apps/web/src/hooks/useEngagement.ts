import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  MAX_CLAPS_PER_USER,
  type ApiSuccessResponse,
  type ArticleClapState,
  type ArticleCommentItem,
  type ArticleCommentLikeState,
  type CreateArticleCommentRequest,
  type UpdateArticleCommentRequest,
} from '@gathr/shared'
import { apiClient } from '../api/client'
import { publicProfileKeys } from './usePublicProfile'

export const engagementKeys = {
  all: ['engagement'] as const,
  comments: (articleId: string) => ['engagement', 'comments', articleId] as const,
}

const patchCommentLike = (
  comments: ArticleCommentItem[],
  commentId: string,
  likeCount: number,
  viewerHasLiked: boolean,
): ArticleCommentItem[] =>
  comments.map((comment) => {
    if (comment.id === commentId) {
      return { ...comment, likeCount, viewerHasLiked }
    }
    if (comment.replies.length === 0) return comment
    return {
      ...comment,
      replies: patchCommentLike(comment.replies, commentId, likeCount, viewerHasLiked),
    }
  })

const findComment = (
  nodes: ArticleCommentItem[],
  commentId: string,
): ArticleCommentItem | undefined => {
  for (const node of nodes) {
    if (node.id === commentId) return node
    const nested = findComment(node.replies, commentId)
    if (nested) return nested
  }
  return undefined
}

export const useArticleComments = (articleId: string | undefined) => {
  return useQuery({
    queryKey: engagementKeys.comments(articleId ?? ''),
    enabled: Boolean(articleId),
    queryFn: async () => {
      const response = await apiClient<ApiSuccessResponse<ArticleCommentItem[]>>(
        `/published-articles/${articleId}/comments`,
      )
      return response.data
    },
  })
}

export const useClapArticle = (articleId: string, username?: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (count?: number) => {
      const response = await apiClient<ApiSuccessResponse<ArticleClapState>>(
        `/published-articles/${articleId}/claps`,
        {
          method: 'POST',
          body: JSON.stringify(count !== undefined ? { count } : {}),
        },
      )
      return response.data
    },
    onMutate: async () => {
      if (!username) return
      const key = publicProfileKeys.article(username, articleId)
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData(key)
      queryClient.setQueryData(key, (current: unknown) => {
        if (!current || typeof current !== 'object') return current
        const record = current as { clapCount?: number; viewerClapCount?: number }
        const viewerClapCount = Math.min(
          MAX_CLAPS_PER_USER,
          (record.viewerClapCount ?? 0) + 1,
        )
        const clapDelta = viewerClapCount > (record.viewerClapCount ?? 0) ? 1 : 0
        return {
          ...record,
          viewerClapCount,
          clapCount: (record.clapCount ?? 0) + clapDelta,
        }
      })
      return { previous, key }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous && context.key) {
        queryClient.setQueryData(context.key, context.previous)
      }
    },
    onSuccess: (data) => {
      if (username) {
        queryClient.setQueryData(
          publicProfileKeys.article(username, articleId),
          (current: unknown) => {
            if (!current || typeof current !== 'object') return current
            return {
              ...current,
              clapCount: data.clapCount,
              viewerClapCount: data.viewerClapCount,
            }
          },
        )
        void queryClient.invalidateQueries({ queryKey: publicProfileKeys.profile(username) })
      }
    },
  })
}

export const useUnclapArticle = (articleId: string, username?: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient<ApiSuccessResponse<ArticleClapState>>(
        `/published-articles/${articleId}/claps`,
        { method: 'DELETE' },
      )
      return response.data
    },
    onSuccess: (data) => {
      if (username) {
        queryClient.setQueryData(
          publicProfileKeys.article(username, articleId),
          (current: unknown) => {
            if (!current || typeof current !== 'object') return current
            return {
              ...current,
              clapCount: data.clapCount,
              viewerClapCount: data.viewerClapCount,
            }
          },
        )
        void queryClient.invalidateQueries({ queryKey: publicProfileKeys.profile(username) })
      }
    },
  })
}

export const useCreateComment = (articleId: string, username?: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateArticleCommentRequest) => {
      const response = await apiClient<ApiSuccessResponse<ArticleCommentItem>>(
        `/published-articles/${articleId}/comments`,
        {
          method: 'POST',
          body: JSON.stringify(input),
        },
      )
      return response.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: engagementKeys.comments(articleId) })
      if (username) {
        void queryClient.invalidateQueries({
          queryKey: publicProfileKeys.article(username, articleId),
        })
        void queryClient.invalidateQueries({ queryKey: publicProfileKeys.profile(username) })
      }
    },
  })
}

export const useUpdateComment = (articleId: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      commentId,
      ...input
    }: UpdateArticleCommentRequest & { commentId: string }) => {
      const response = await apiClient<ApiSuccessResponse<ArticleCommentItem>>(
        `/published-articles/${articleId}/comments/${commentId}`,
        {
          method: 'PATCH',
          body: JSON.stringify(input),
        },
      )
      return response.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: engagementKeys.comments(articleId) })
    },
  })
}

export const useDeleteComment = (articleId: string, username?: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (commentId: string) => {
      const response = await apiClient<ApiSuccessResponse<{ deleted: boolean; commentId: string }>>(
        `/published-articles/${articleId}/comments/${commentId}`,
        { method: 'DELETE' },
      )
      return response.data
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: engagementKeys.comments(articleId) })
      if (username) {
        void queryClient.invalidateQueries({
          queryKey: publicProfileKeys.article(username, articleId),
        })
        void queryClient.invalidateQueries({ queryKey: publicProfileKeys.profile(username) })
      }
    },
  })
}

export const useLikeComment = (articleId: string) => {
  const queryClient = useQueryClient()
  const key = engagementKeys.comments(articleId)

  return useMutation({
    mutationFn: async (commentId: string) => {
      const response = await apiClient<ApiSuccessResponse<ArticleCommentLikeState>>(
        `/published-articles/${articleId}/comments/${commentId}/likes`,
        { method: 'POST' },
      )
      return response.data
    },
    onMutate: async (commentId) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<ArticleCommentItem[]>(key)
      queryClient.setQueryData<ArticleCommentItem[]>(key, (current) => {
        if (!current) return current
        const target = findComment(current, commentId)
        if (!target || target.viewerHasLiked) return current
        return patchCommentLike(current, commentId, target.likeCount + 1, true)
      })
      return { previous }
    },
    onError: (_error, _commentId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous)
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData<ArticleCommentItem[]>(key, (current) => {
        if (!current) return current
        return patchCommentLike(current, data.commentId, data.likeCount, data.viewerHasLiked)
      })
    },
  })
}

export const useUnlikeComment = (articleId: string) => {
  const queryClient = useQueryClient()
  const key = engagementKeys.comments(articleId)

  return useMutation({
    mutationFn: async (commentId: string) => {
      const response = await apiClient<ApiSuccessResponse<ArticleCommentLikeState>>(
        `/published-articles/${articleId}/comments/${commentId}/likes`,
        { method: 'DELETE' },
      )
      return response.data
    },
    onMutate: async (commentId) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<ArticleCommentItem[]>(key)
      queryClient.setQueryData<ArticleCommentItem[]>(key, (current) => {
        if (!current) return current
        const target = findComment(current, commentId)
        if (!target || !target.viewerHasLiked) return current
        return patchCommentLike(current, commentId, Math.max(0, target.likeCount - 1), false)
      })
      return { previous }
    },
    onError: (_error, _commentId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(key, context.previous)
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData<ArticleCommentItem[]>(key, (current) => {
        if (!current) return current
        return patchCommentLike(current, data.commentId, data.likeCount, data.viewerHasLiked)
      })
    },
  })
}
