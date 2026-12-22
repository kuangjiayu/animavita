export const notificationKeys = {
  all: ['notifications'] as const,
  feed: () => [...notificationKeys.all, 'feed'] as const,
  unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
}
