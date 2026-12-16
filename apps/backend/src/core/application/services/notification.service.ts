import { Inject, Injectable } from '@nestjs/common';
import Notification, {
  NotificationType,
} from '../../domain/notification/notification';
import NotificationRepository, {
  NOTIFICATION_REPOSITORY,
} from '../repositories/notification.repository';

type BaseEvent = {
  recipientId: string;
  actorId: string;
  postId: string;
};

/**
 * 通知的唯一入口：所有触发点都走这里，保证两条规则不漏：
 * 1. 不给自己发通知
 * 2. 点赞/收藏做去重，评论/回复不去重
 */
@Injectable()
export default class NotificationService {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: NotificationRepository,
  ) {}

  async notify(
    type: NotificationType,
    {
      recipientId,
      actorId,
      postId,
      commentId,
    }: BaseEvent & { commentId?: string },
  ) {
    if (recipientId === actorId) return;

    const notification = Notification.create({
      recipientId,
      actorId,
      type,
      postId,
      commentId,
    });

    const dedupe = type === 'post_liked' || type === 'post_favorited';

    await this.notificationRepository.add(notification, { dedupe });
  }
}
