export type NotificationType =
  | 'post_liked'
  | 'post_favorited'
  | 'post_commented'
  | 'comment_replied'

export type NotificationItem = {
  id: string
  type: NotificationType
  postId: string
  commentId: string | null
  actorId: string
  actorName: string
  postExcerpt: string
  read: boolean
  createdAt: string
}

export type NotificationFeed = {
  items: NotificationItem[]
  nextCursor: string | null
  unreadCount: number
}

export type NotificationUnreadCount = {
  unreadCount: number
}
