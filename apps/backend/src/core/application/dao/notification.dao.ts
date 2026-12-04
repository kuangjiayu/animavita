import { NotificationDto } from '../dto/notification.dto';

export const NOTIFICATION_DAO = 'NOTIFICATION_DAO';

export interface NotificationDao {
  listByRecipient(
    recipientId: string,
    options: { cursor?: string; limit?: number },
  ): Promise<{ items: NotificationDto[]; nextCursor: string | null }>;
}
