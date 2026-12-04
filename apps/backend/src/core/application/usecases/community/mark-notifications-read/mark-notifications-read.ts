import { Inject, Injectable } from '@nestjs/common';
import NotificationRepository, {
  NOTIFICATION_REPOSITORY,
} from '../../../repositories/notification.repository';

@Injectable()
export default class MarkNotificationsRead {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: NotificationRepository,
  ) {}

  async execute(recipientId: string) {
    await this.notificationRepository.markAllRead(recipientId);

    return { unreadCount: 0 };
  }
}
