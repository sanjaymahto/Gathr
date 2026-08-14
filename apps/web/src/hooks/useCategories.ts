import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  ApiSuccessResponse,
  CategoryResponse,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from '@gathr/shared'
import { apiClient } from '../api/client'
import { articleKeys } from './useArticles'
import { sourceKeys } from './useSources'

/** Keep in sync with LIBRARY_REFETCH_INTERVAL_MS in useArticles. */
const LIBRARY_REFETCH_INTERVAL_MS = 15 * 1000

export const categoryKeys = {
  all: ['categories'] as const,
}

const invalidateCategoryDependents = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: categoryKeys.all })
  queryClient.invalidateQueries({ queryKey: sourceKeys.all })
  queryClient.invalidateQueries({ queryKey: articleKeys.all })
}

export const useCategories = () => {
  return useQuery({
    queryKey: categoryKeys.all,
    queryFn: async () => {
      const response = await apiClient<ApiSuccessResponse<CategoryResponse[]>>('/categories')
      return response.data
    },
    refetchOnWindowFocus: true,
    // Sidebar counts are always visible; keep them in sync with extension bookmarks
    refetchInterval: LIBRARY_REFETCH_INTERVAL_MS,
  })
}

export const useCreateCategory = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: CreateCategoryRequest) => {
      const response = await apiClient<ApiSuccessResponse<CategoryResponse>>('/categories', {
        method: 'POST',
        body: JSON.stringify(input),
      })
      return response.data
    },
    onSuccess: () => {
      invalidateCategoryDependents(queryClient)
    },
  })
}

export const useUpdateCategory = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: UpdateCategoryRequest }) => {
      const response = await apiClient<ApiSuccessResponse<CategoryResponse>>(
        `/categories/${id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(input),
        },
      )
      return response.data
    },
    onSuccess: () => {
      invalidateCategoryDependents(queryClient)
    },
  })
}

export const useDeleteCategory = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      await apiClient(`/categories/${id}`, { method: 'DELETE' })
    },
    onSuccess: () => {
      invalidateCategoryDependents(queryClient)
    },
  })
}

export const getCategoryLabel = (
  categories: CategoryResponse[],
  slug: string | null | undefined,
) => {
  if (!slug) return 'General'
  return categories.find((category) => category.slug === slug)?.label ?? slug.replace(/_/g, ' ')
}

export const buildFilterCategories = (categories: CategoryResponse[]) => [
  { value: 'ALL' as const, label: 'All' },
  ...categories.map((category) => ({
    value: category.slug,
    label: category.label,
  })),
]
