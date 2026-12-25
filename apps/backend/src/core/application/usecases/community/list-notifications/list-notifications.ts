import { Inject, Injectable } from '@nestjs/common';
import {
  NOTIFICATION_DAO,
  NotificationDao,
} from '../../../dao/notification.dao';
import { NotificationFeed } from '../../../dto/notification.dto';
import NotificationRepository, {
  NOTIFICATION_REPOSITORY,
} from '../../../repositories/notification.repository';

@Injectable()
export default class ListNotifications {
  constructor(
    @Inject(NOTIFICATION_DAO) private readonly notificationDao: NotificationDao,
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: NotificationRepository,
  ) {}

  async execute(
    recipientId: string,
    { cursor }: { cursor?: string },
  ): Promise<NotificationFeed> {
    const [page, unreadCount] = await Promise.all([
      this.notificationDao.listByRecipient(recipientId, { cursor, limit: 20 }),
      this.notificationRepository.countUnread(recipientId),
    ]);

    return { ...page, unreadCount };
  }
}
