import { request } from '../../../api'
import type {
  NotificationFeed,
  NotificationUnreadCount,
} from '../types/notification.types'

export function fetchNotifications(cursor?: string): Promise<NotificationFeed> {
  if (!cursor) return request<NotificationFeed>('/notifications')
  return request<NotificationFeed>(
    `/notifications?cursor=${encodeURIComponent(cursor)}`,
  )
}

export function fetchUnreadNotificationCount(): Promise<NotificationUnreadCount> {
  return request<NotificationUnreadCount>('/notifications/unread-count')
}

export function markAllNotificationsRead(): Promise<NotificationUnreadCount> {
  return request<NotificationUnreadCount>('/notifications/read-all', {
    method: 'POST',
  })
}
