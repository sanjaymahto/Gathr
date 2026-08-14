import { useQuery } from '@tanstack/react-query'
import type { ApiSuccessResponse, DailyDigestResponse } from '@gathr/shared'
import { apiClient } from '../api/client'

export const digestKeys = {
  today: ['digests', 'today'] as const,
}

export const useTodayDigest = () =>
  useQuery({
    queryKey: digestKeys.today,
    queryFn: async () => {
      const response = await apiClient<ApiSuccessResponse<DailyDigestResponse>>('/digests/today')
      return response.data
    },
  })
