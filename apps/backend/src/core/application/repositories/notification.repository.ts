import Notification from '../../domain/notification/notification';

export const NOTIFICATION_REPOSITORY = 'NOTIFICATION_REPOSITORY';

export default interface NotificationRepository {
  /** 插入通知；dedupe=true 时同 (接收者, 操作者, 帖子, 类型) 只保留一条 */
  add(
    notification: Notification,
    options?: { dedupe?: boolean },
  ): Promise<void>;
  countUnread(recipientId: string): Promise<number>;
  markAllRead(recipientId: string): Promise<void>;
  removeByPost(postId: string): Promise<void>;
}
