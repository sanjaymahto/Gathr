import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  type ApiSuccessResponse,
  type ArticleDetail,
  type ArticleWithRelations,
  type BookmarkUrlResponse,
  type GetArticlesQuery,
  type MarkOpenedResponse,
  type MarkReadResponse,
  type UpdateBookmarkNoteResponse,
} from '@gathr/shared'
import { apiClient } from '../api/client'
import { categoryKeys } from './useCategories'
import { publicProfileKeys } from './usePublicProfile'
import { useUiStore } from '../stores/uiStore'

export const ARTICLE_PAGE_SIZE = 20
export const ARTICLE_REFETCH_INTERVAL_MS = 10 * 60 * 1000
/** Faster poll while viewing Bookmarks/Favourites so extension saves show up sooner. */
export const LIBRARY_REFETCH_INTERVAL_MS = 15 * 1000

export const articleKeys = {
  all: ['articles'] as const,
  list: (query: Omit<GetArticlesQuery, 'page'>) => ['articles', query] as const,
}

const buildArticleParams = (query: GetArticlesQuery) => {
  const params = new URLSearchParams()
  if (query.category) params.set('category', query.category)
  if (query.saved) params.set('saved', 'true')
  if (query.favorite) params.set('favorite', 'true')
  if (query.unread) params.set('unread', 'true')
  if (query.feed) params.set('feed', query.feed)
  if (query.grouped === true) params.set('grouped', 'true')
  if (query.grouped === false) params.set('grouped', 'false')
  if (query.q) params.set('q', query.q)
  if (query.sort) params.set('sort', query.sort)
  if (query.limit) params.set('limit', String(query.limit))
  if (query.page) params.set('page', String(query.page))
  if (query.sourceId) params.set('sourceId', query.sourceId)
  return params
}

export const useArticles = () => {
  const selectedCategory = useUiStore((state) => state.selectedCategory)
  const selectedBookmarkCategory = useUiStore((state) => state.selectedBookmarkCategory)
  const selectedFavoriteCategory = useUiStore((state) => state.selectedFavoriteCategory)
  const selectedSourceId = useUiStore((state) => state.selectedSourceId)
  const showSavedOnly = useUiStore((state) => state.showSavedOnly)
  const showFavoritesOnly = useUiStore((state) => state.showFavoritesOnly)
  const feedMode = useUiStore((state) => state.feedMode)
  const searchQuery = useUiStore((state) => state.searchQuery)
  const articleSort = useUiStore((state) => state.articleSort)

  const activeCategory = showSavedOnly
    ? selectedBookmarkCategory
    : showFavoritesOnly
      ? selectedFavoriteCategory
      : selectedCategory

  const isMainFeed = !showSavedOnly && !showFavoritesOnly

  const filters: Omit<GetArticlesQuery, 'page'> = {
    sort: articleSort,
    limit: ARTICLE_PAGE_SIZE,
    ...(activeCategory !== 'ALL' ? { category: activeCategory } : {}),
    ...(showSavedOnly ? { saved: true } : {}),
    ...(showFavoritesOnly ? { favorite: true } : {}),
    ...(isMainFeed ? { feed: feedMode, grouped: true } : {}),
    ...(searchQuery ? { q: searchQuery } : {}),
    ...(selectedSourceId !== 'ALL' ? { sourceId: selectedSourceId, grouped: false } : {}),
  }

  return useInfiniteQuery({
    queryKey: articleKeys.list(filters),
    queryFn: async ({ pageParam }) => {
      const params = buildArticleParams({ ...filters, page: pageParam })

      const response = await apiClient<ApiSuccessResponse<ArticleWithRelations[]>>(
        `/articles?${params.toString()}`,
      )

      return response
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      const total = lastPage.meta?.total ?? 0
      const loadedCount = lastPageParam * ARTICLE_PAGE_SIZE
      return loadedCount < total ? lastPageParam + 1 : undefined
    },
    refetchInterval:
      showSavedOnly || showFavoritesOnly
        ? LIBRARY_REFETCH_INTERVAL_MS
        : ARTICLE_REFETCH_INTERVAL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  })
}

export const useSaveArticle = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ articleId, saved }: { articleId: string; saved: boolean }) => {
      if (saved) {
        await apiClient(`/articles/${articleId}/save`, { method: 'DELETE' })
        return false
      }

      await apiClient(`/articles/${articleId}/save`, { method: 'POST' })
      return true
    },
    onMutate: async ({ articleId, saved }) => {
      await queryClient.cancelQueries({ queryKey: articleKeys.all })
      await queryClient.cancelQueries({ queryKey: publicProfileKeys.all })

      const previousQueries = queryClient.getQueriesData<{
        pages: Array<{ data: ArticleWithRelations[]; meta?: { total?: number } }>
      }>({ queryKey: articleKeys.all })

      previousQueries.forEach(([queryKey, data]) => {
        if (!data?.pages) return

        queryClient.setQueryData(queryKey, {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            data: page.data.map((article) =>
              article.id === articleId ? { ...article, isSaved: !saved } : article,
            ),
          })),
        })
      })

      queryClient.setQueriesData(
        { queryKey: publicProfileKeys.all },
        (current: unknown) => {
          if (!current || typeof current !== 'object') return current
          const record = current as Record<string, unknown>
          if ('isSaved' in record && 'id' in record && record.id === articleId) {
            return { ...record, isSaved: !saved }
          }
          if ('articles' in record && Array.isArray(record.articles)) {
            return {
              ...record,
              articles: record.articles.map((article) =>
                article &&
                typeof article === 'object' &&
                'id' in article &&
                (article as { id: string }).id === articleId
                  ? { ...article, isSaved: !saved }
                  : article,
              ),
            }
          }
          return current
        },
      )

      return { previousQueries }
    },
    onError: (_error, _variables, context) => {
      context?.previousQueries.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data)
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all })
      queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      queryClient.invalidateQueries({ queryKey: publicProfileKeys.all })
    },
  })
}

export const useFavoriteArticle = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ articleId, favorite }: { articleId: string; favorite: boolean }) => {
      if (favorite) {
        await apiClient(`/articles/${articleId}/favorite`, { method: 'DELETE' })
        return false
      }

      await apiClient(`/articles/${articleId}/favorite`, { method: 'POST' })
      return true
    },
    onMutate: async ({ articleId, favorite }) => {
      await queryClient.cancelQueries({ queryKey: articleKeys.all })
      await queryClient.cancelQueries({ queryKey: publicProfileKeys.all })

      const previousQueries = queryClient.getQueriesData<{
        pages: Array<{ data: ArticleWithRelations[]; meta?: { total?: number } }>
      }>({ queryKey: articleKeys.all })

      previousQueries.forEach(([queryKey, data]) => {
        if (!data?.pages) return

        queryClient.setQueryData(queryKey, {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            data: page.data.map((article) =>
              article.id === articleId ? { ...article, isFavorite: !favorite } : article,
            ),
          })),
        })
      })

      queryClient.setQueriesData(
        { queryKey: publicProfileKeys.all },
        (current: unknown) => {
          if (!current || typeof current !== 'object') return current
          const record = current as Record<string, unknown>
          if ('isFavorite' in record && 'id' in record && record.id === articleId) {
            return { ...record, isFavorite: !favorite }
          }
          if ('articles' in record && Array.isArray(record.articles)) {
            return {
              ...record,
              articles: record.articles.map((article) =>
                article &&
                typeof article === 'object' &&
                'id' in article &&
                (article as { id: string }).id === articleId
                  ? { ...article, isFavorite: !favorite }
                  : article,
              ),
            }
          }
          return current
        },
      )

      return { previousQueries }
    },
    onError: (_error, _variables, context) => {
      context?.previousQueries.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data)
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all })
      queryClient.invalidateQueries({ queryKey: categoryKeys.all })
      queryClient.invalidateQueries({ queryKey: [...articleKeys.all, 'detail'] })
      queryClient.invalidateQueries({ queryKey: publicProfileKeys.all })
    },
  })
}

export const useBookmarkUrl = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ url, category }: { url: string; category?: string }) => {
      const response = await apiClient<ApiSuccessResponse<BookmarkUrlResponse>>('/bookmarks', {
        method: 'POST',
        body: JSON.stringify({ url, category }),
      })

      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all })
      queryClient.invalidateQueries({ queryKey: categoryKeys.all })
    },
  })
}

export const useMarkRead = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ articleId, read }: { articleId: string; read: boolean }) => {
      const response = await apiClient<ApiSuccessResponse<MarkReadResponse>>(
        `/articles/${articleId}/read`,
        {
          method: 'PATCH',
          body: JSON.stringify({ read }),
        },
      )

      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all })
    },
  })
}

export const useMarkArticleOpened = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (articleId: string) => {
      const response = await apiClient<ApiSuccessResponse<MarkOpenedResponse>>(
        `/articles/${articleId}/opened`,
        { method: 'POST' },
      )

      return response.data
    },
    onMutate: async (articleId) => {
      await queryClient.cancelQueries({ queryKey: articleKeys.all })

      const previousQueries = queryClient.getQueriesData<{
        pages: Array<{ data: ArticleWithRelations[]; meta?: { total?: number } }>
      }>({ queryKey: articleKeys.all })

      previousQueries.forEach(([queryKey, data]) => {
        if (!data?.pages) return

        queryClient.setQueryData(queryKey, {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            data: page.data.map((article) =>
              article.id === articleId ? { ...article, isOpened: true } : article,
            ),
          })),
        })
      })

      queryClient.setQueryData(
        [...articleKeys.all, 'detail', articleId],
        (current: ArticleWithRelations | ArticleDetail | undefined) =>
          current ? { ...current, isOpened: true } : current,
      )

      return { previousQueries }
    },
    onError: (_error, _articleId, context) => {
      context?.previousQueries.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data)
      })
    },
    onSettled: (_data, _error, articleId) => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all })
      queryClient.invalidateQueries({ queryKey: [...articleKeys.all, 'detail', articleId] })
    },
  })
}

export const useUpdateReadProgress = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ articleId, progress }: { articleId: string; progress: number }) => {
      const response = await apiClient<
        ApiSuccessResponse<{ articleId: string; readProgress: number; isRead: boolean }>
      >(`/articles/${articleId}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({ progress }),
      })

      return response.data
    },
    onSuccess: (data) => {
      queryClient.setQueryData(
        [...articleKeys.all, 'detail', data.articleId],
        (current: ArticleDetail | undefined) =>
          current
            ? {
                ...current,
                readProgress: data.readProgress,
                isRead: data.isRead,
                isOpened: true,
              }
            : current,
      )
    },
  })
}

export const useUpdateBookmarkNote = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ articleId, note }: { articleId: string; note: string | null }) => {
      const response = await apiClient<ApiSuccessResponse<UpdateBookmarkNoteResponse>>(
        `/articles/${articleId}/note`,
        {
          method: 'PATCH',
          body: JSON.stringify({ note }),
        },
      )

      return response.data
    },
    onMutate: async ({ articleId, note }) => {
      await queryClient.cancelQueries({ queryKey: articleKeys.all })

      const previousQueries = queryClient.getQueriesData<{
        pages: Array<{ data: ArticleWithRelations[]; meta?: { total?: number } }>
      }>({ queryKey: articleKeys.all })

      previousQueries.forEach(([queryKey, data]) => {
        if (!data?.pages) return

        queryClient.setQueryData(queryKey, {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            data: page.data.map((article) =>
              article.id === articleId ? { ...article, note } : article,
            ),
          })),
        })
      })

      return { previousQueries }
    },
    onError: (_error, _variables, context) => {
      context?.previousQueries.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data)
      })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: articleKeys.all })
      queryClient.invalidateQueries({ queryKey: [...articleKeys.all, 'detail'] })
    },
  })
}
