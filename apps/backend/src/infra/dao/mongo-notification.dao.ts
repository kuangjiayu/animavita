import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { NotificationDao } from '../../core/application/dao/notification.dao';
import { NotificationDto } from '../../core/application/dto/notification.dto';
import {
  MongoNotification,
  NotificationDocument,
} from '../mongo/schemas/notification.schema';

type PopulatedActor = { _id: unknown; name?: string };
type PopulatedPost = { _id: unknown; content?: string };

@Injectable()
export default class MongoNotificationDao implements NotificationDao {
  constructor(
    @InjectModel(MongoNotification.name)
    private readonly notificationModel: Model<NotificationDocument>,
  ) {}

  async listByRecipient(
    recipientId: string,
    { cursor, limit = 20 }: { cursor?: string; limit?: number },
  ): Promise<{ items: NotificationDto[]; nextCursor: string | null }> {
    if (!isValidObjectId(recipientId)) {
      return { items: [], nextCursor: null };
    }

    const filter: Record<string, unknown> = {
      recipientId: new Types.ObjectId(recipientId),
    };

    if (cursor) {
      const before = new Date(cursor);

      if (!Number.isNaN(before.getTime())) {
        filter.createdAt = { $lt: before };
      }
    }

    const documents = await this.notificationModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(limit + 1)
      .populate('actorId', 'name')
      .populate('postId', 'content')
      .exec();

    const hasMore = documents.length > limit;
    const page = hasMore ? documents.slice(0, limit) : documents;
    const last = page[page.length - 1];

    const items = page.map((document) => {
      const actor = document.actorId as unknown as PopulatedActor;
      const post = document.postId as unknown as PopulatedPost;
      const excerpt = (post?.content ?? '').slice(0, 40);

      return {
        id: document.id,
        type: document.type as NotificationDto['type'],
        postId: String(post?._id ?? ''),
        commentId: document.commentId ? document.commentId.toString() : null,
        actorId: String(actor?._id ?? actor),
        actorName: actor?.name ?? '',
        postExcerpt: excerpt,
        read: document.read,
        createdAt: new Date(
          document.createdAt as unknown as string,
        ).toISOString(),
      };
    });

    return {
      items,
      nextCursor:
        hasMore && last
          ? new Date(last.createdAt as unknown as string).toISOString()
          : null,
    };
  }
}
