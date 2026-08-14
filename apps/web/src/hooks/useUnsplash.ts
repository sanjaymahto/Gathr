import { useMutation, useQuery } from '@tanstack/react-query'
import type { ApiSuccessResponse, UnsplashSearchResult } from '@gathr/shared'
import { apiClient } from '../api/client'

export const unsplashKeys = {
  all: ['unsplash'] as const,
  search: (query: string, page: number) => ['unsplash', 'search', query, page] as const,
}

export const useUnsplashSearch = (query: string, page = 1, enabled = true) => {
  const trimmed = query.trim()

  return useQuery({
    queryKey: unsplashKeys.search(trimmed, page),
    enabled: enabled && trimmed.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const params = new URLSearchParams({
        query: trimmed,
        page: String(page),
        perPage: '20',
      })
      const response = await apiClient<ApiSuccessResponse<UnsplashSearchResult>>(
        `/unsplash/search?${params.toString()}`,
        { suppressErrorToast: true },
      )
      return response.data
    },
  })
}

export const useTrackUnsplashDownload = () => {
  return useMutation({
    mutationFn: async (downloadLocation: string) => {
      await apiClient<ApiSuccessResponse<{ tracked: boolean }>>('/unsplash/download', {
        method: 'POST',
        body: JSON.stringify({ downloadLocation }),
        suppressErrorToast: true,
      })
    },
  })
}
