import { Inject, Injectable } from '@nestjs/common';
import NotificationRepository, {
  NOTIFICATION_REPOSITORY,
} from '../../../repositories/notification.repository';

@Injectable()
export default class GetUnreadNotificationCount {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: NotificationRepository,
  ) {}

  async execute(recipientId: string) {
    const unreadCount = await this.notificationRepository.countUnread(
      recipientId,
    );

    return { unreadCount };
  }
}
