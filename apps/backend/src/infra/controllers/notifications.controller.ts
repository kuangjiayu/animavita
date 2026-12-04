import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import ListNotifications from '../../core/application/usecases/community/list-notifications/list-notifications';
import GetUnreadNotificationCount from '../../core/application/usecases/community/get-unread-notification-count/get-unread-notification-count';
import MarkNotificationsRead from '../../core/application/usecases/community/mark-notifications-read/mark-notifications-read';

@Controller('api/v1/notifications')
@UseGuards(AccessTokenGuard)
export class NotificationsController {
  constructor(
    private readonly listNotifications: ListNotifications,
    private readonly getUnreadCount: GetUnreadNotificationCount,
    private readonly markRead: MarkNotificationsRead,
  ) {}

  @Get()
  async list(@User() { sub: userId }: any, @Query('cursor') cursor?: string) {
    return this.listNotifications.execute(userId, { cursor });
  }

  @Get('unread-count')
  async unreadCount(@User() { sub: userId }: any) {
    return this.getUnreadCount.execute(userId);
  }

  @Post('read-all')
  async readAll(@User() { sub: userId }: any) {
    return this.markRead.execute(userId);
  }
}
