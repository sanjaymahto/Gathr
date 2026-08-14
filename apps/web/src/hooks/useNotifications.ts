import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { NotificationItem, NotificationListResponse } from '@gathr/shared'
import { notificationsApi } from '../api/notifications'
import { useAuthStore } from '../stores/authStore'

export const UNREAD_COUNT_REFETCH_MS = 30_000

export const notificationKeys = {
  all: ['notifications'] as const,
  list: () => ['notifications', 'list'] as const,
  unreadCount: () => ['notifications', 'unread-count'] as const,
}

export const useUnreadNotificationCount = () => {
  const user = useAuthStore((state) => state.user)

  return useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: async () => {
      const response = await notificationsApi.unreadCount()
      return response.data.count
    },
    enabled: Boolean(user),
    refetchInterval: UNREAD_COUNT_REFETCH_MS,
    refetchOnWindowFocus: true,
  })
}

export const useNotificationList = (enabled: boolean) => {
  const user = useAuthStore((state) => state.user)

  return useQuery({
    queryKey: notificationKeys.list(),
    queryFn: async () => {
      const response = await notificationsApi.list()
      return response.data
    },
    enabled: Boolean(user) && enabled,
  })
}

export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await notificationsApi.markRead(id)
      return response.data
    },
    onSuccess: (item) => {
      queryClient.setQueryData(
        notificationKeys.list(),
        (current: NotificationListResponse | undefined) => {
          if (!current) return current
          return {
            ...current,
            items: current.items.map((entry: NotificationItem) =>
              entry.id === item.id ? item : entry,
            ),
          }
        },
      )
      void queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount() })
    },
  })
}

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const response = await notificationsApi.markAllRead()
      return response.data
    },
    onSuccess: () => {
      queryClient.setQueryData(
        notificationKeys.list(),
        (current: NotificationListResponse | undefined) => {
          if (!current) return current
          const now = new Date().toISOString()
          return {
            ...current,
            items: current.items.map((entry) =>
              entry.readAt ? entry : { ...entry, readAt: now },
            ),
          }
        },
      )
      queryClient.setQueryData(notificationKeys.unreadCount(), 0)
    },
  })
}

export const useClearAllNotifications = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      const response = await notificationsApi.clearAll()
      return response.data
    },
    onSuccess: () => {
      queryClient.setQueryData(notificationKeys.list(), {
        items: [],
        nextCursor: null,
      } satisfies NotificationListResponse)
      queryClient.setQueryData(notificationKeys.unreadCount(), 0)
    },
  })
}
