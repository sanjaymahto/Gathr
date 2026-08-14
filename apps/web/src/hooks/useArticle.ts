import { useQuery } from '@tanstack/react-query'
import type { ApiSuccessResponse, ArticleDetail } from '@gathr/shared'
import { apiClient } from '../api/client'
import { articleKeys } from './useArticles'

export const useArticle = (articleId: string) => {
  return useQuery({
    queryKey: [...articleKeys.all, 'detail', articleId],
    queryFn: async () => {
      const response = await apiClient<ApiSuccessResponse<ArticleDetail>>(
        `/articles/${articleId}`,
      )

      return response.data
    },
    enabled: Boolean(articleId),
  })
}
