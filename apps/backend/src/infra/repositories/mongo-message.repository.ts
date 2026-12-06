import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import Message from '../../core/domain/chat/message';
import { MessageRepository } from '../../core/application/repositories/chat.repository';
import { MessageDocument, MongoMessage } from '../mongo/schemas/chat.schema';

@Injectable()
export default class MongoMessageRepository implements MessageRepository {
  constructor(
    @InjectModel(MongoMessage.name)
    private readonly messageModel: Model<MessageDocument>,
  ) {}

  async listByConversation(
    conversationId: string,
    { cursor, limit = 30 }: { cursor?: string; limit?: number },
  ): Promise<Message[]> {
    if (!isValidObjectId(conversationId)) return [];

    const filter: Record<string, unknown> = {
      conversationId: new Types.ObjectId(conversationId),
    };

    // 聊天习惯是「往上翻历史」：按时间倒序取一页，再反转成升序返回
    if (cursor) {
      const before = new Date(cursor);

      if (!Number.isNaN(before.getTime())) {
        filter.createdAt = { $lt: before };
      }
    }

    const documents = await this.messageModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return documents.reverse().map((document) =>
      Message.create({
        id: document._id.toString(),
        conversationId: document.conversationId.toString(),
        senderId: document.senderId.toString(),
        content: document.content,
        readAt: document.readAt
          ? new Date(document.readAt as unknown as string)
          : undefined,
        createdAt: new Date(document.createdAt as unknown as string),
      }),
    );
  }

  async store(message: Message): Promise<{ id: string }> {
    const document = await this.messageModel.create({
      conversationId: new Types.ObjectId(message.conversationId),
      senderId: new Types.ObjectId(message.senderId),
      content: message.content,
      readAt: null,
    });

    return { id: document.id };
  }
}
