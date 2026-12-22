import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/vue-query'
import type { InfiniteData } from '@tanstack/vue-query'
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
} from '../api/notification.api'
import { notificationKeys } from '../api/notification.queries'
import type {
  NotificationFeed,
  NotificationItem,
} from '../types/notification.types'

export function useNotificationsFeedQuery() {
  return useInfiniteQuery({
    queryKey: notificationKeys.feed(),
    queryFn: ({ pageParam }) => fetchNotifications(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  })
}

export function useUnreadNotificationCountQuery() {
  return useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: fetchUnreadNotificationCount,
    staleTime: 0,
  })
}

function markItemsRead(item: NotificationItem): NotificationItem {
  return item.read ? item : { ...item, read: true }
}

function markFeedRead(
  data: InfiniteData<NotificationFeed> | undefined,
): InfiniteData<NotificationFeed> | undefined {
  if (!data) return data

  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      items: page.items.map(markItemsRead),
      unreadCount: 0,
    })),
  }
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: async (data) => {
      queryClient.setQueryData(notificationKeys.unreadCount(), data)
      queryClient.setQueryData<InfiniteData<NotificationFeed>>(
        notificationKeys.feed(),
        (old) => markFeedRead(old),
      )
      await queryClient.invalidateQueries({
        queryKey: notificationKeys.feed(),
      })
    },
  })
}
