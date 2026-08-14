import type {
  ApiSuccessResponse,
  NotificationItem,
  NotificationListResponse,
  UnreadCountResponse,
} from '@gathr/shared'
import { apiClient } from './client'

export const notificationsApi = {
  list: (params?: { cursor?: string; limit?: number }) => {
    const search = new URLSearchParams()
    if (params?.cursor) search.set('cursor', params.cursor)
    if (params?.limit) search.set('limit', String(params.limit))
    const query = search.toString()
    return apiClient<ApiSuccessResponse<NotificationListResponse>>(
      `/notifications${query ? `?${query}` : ''}`,
    )
  },

  unreadCount: () =>
    apiClient<ApiSuccessResponse<UnreadCountResponse>>('/notifications/unread-count', {
      suppressErrorToast: true,
    }),

  markRead: (id: string) =>
    apiClient<ApiSuccessResponse<NotificationItem>>(`/notifications/${id}/read`, {
      method: 'POST',
    }),

  markAllRead: () =>
    apiClient<ApiSuccessResponse<{ updated: number }>>('/notifications/read-all', {
      method: 'POST',
    }),

  clearAll: () =>
    apiClient<ApiSuccessResponse<{ deleted: number }>>('/notifications', {
      method: 'DELETE',
    }),
}
