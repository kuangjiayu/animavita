import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import Notification from '../../core/domain/notification/notification';
import NotificationRepository from '../../core/application/repositories/notification.repository';
import {
  MongoNotification,
  NotificationDocument,
} from '../mongo/schemas/notification.schema';

@Injectable()
export default class MongoNotificationRepository
  implements NotificationRepository
{
  constructor(
    @InjectModel(MongoNotification.name)
    private readonly notificationModel: Model<NotificationDocument>,
  ) {}

  async add(
    notification: Notification,
    options: { dedupe?: boolean } = {},
  ): Promise<void> {
    const document = {
      recipientId: new Types.ObjectId(notification.recipientId),
      actorId: new Types.ObjectId(notification.actorId),
      type: notification.type,
      postId: new Types.ObjectId(notification.postId),
      commentId: notification.commentId
        ? new Types.ObjectId(notification.commentId)
        : null,
      read: false,
    };

    if (options.dedupe) {
      // 已存在就不重复插入；唯一索引兜底并发
      await this.notificationModel.updateOne(
        {
          recipientId: document.recipientId,
          actorId: document.actorId,
          postId: document.postId,
          type: document.type,
        },
        { $setOnInsert: document },
        { upsert: true },
      );

      return;
    }

    await this.notificationModel.create(document);
  }

  async countUnread(recipientId: string): Promise<number> {
    if (!isValidObjectId(recipientId)) return 0;

    return this.notificationModel.countDocuments({
      recipientId: new Types.ObjectId(recipientId),
      read: false,
    });
  }

  async markAllRead(recipientId: string): Promise<void> {
    if (!isValidObjectId(recipientId)) return;

    await this.notificationModel.updateMany(
      { recipientId: new Types.ObjectId(recipientId), read: false },
      { $set: { read: true } },
    );
  }

  async removeByPost(postId: string): Promise<void> {
    if (!isValidObjectId(postId)) return;

    await this.notificationModel.deleteMany({
      postId: new Types.ObjectId(postId),
    });
  }
}
