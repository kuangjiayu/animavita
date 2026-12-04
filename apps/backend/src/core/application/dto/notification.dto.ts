export type NotificationDto = {
  id: string;
  type: 'post_liked' | 'post_favorited' | 'post_commented' | 'comment_replied';
  postId: string;
  commentId: string | null;
  actorId: string;
  actorName: string;
  postExcerpt: string;
  read: boolean;
  createdAt: string;
};

export type NotificationFeed = {
  items: NotificationDto[];
  nextCursor: string | null;
  unreadCount: number;
};
