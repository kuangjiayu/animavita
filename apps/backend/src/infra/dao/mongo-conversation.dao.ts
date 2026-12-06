import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ConversationDao } from '../../core/application/dao/conversation.dao';
import { ConversationDto } from '../../core/application/dto/chat.dto';
import {
  ConversationDocument,
  MessageDocument,
  MongoConversation,
  MongoMessage,
} from '../mongo/schemas/chat.schema';

type PopulatedName = { _id: unknown; name?: string };

@Injectable()
export default class MongoConversationDao implements ConversationDao {
  constructor(
    @InjectModel(MongoConversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(MongoMessage.name)
    private readonly messageModel: Model<MessageDocument>,
  ) {}

  async listByUser(userId: string): Promise<ConversationDto[]> {
    const me = new Types.ObjectId(userId);

    const documents = await this.conversationModel
      .find({ $or: [{ adopterId: me }, { ownerId: me }] })
      .sort({ lastMessageAt: -1 })
      .populate('petId', 'name')
      .populate('adopterId', 'name')
      .populate('ownerId', 'name')
      .limit(50)
      .exec();

    const items: ConversationDto[] = [];

    for (const document of documents) {
      const pet = document.petId as unknown as PopulatedName;
      const adopter = document.adopterId as unknown as PopulatedName;
      const owner = document.ownerId as unknown as PopulatedName;
      const adopterId = String(adopter?._id ?? adopter);
      const ownerId = String(owner?._id ?? owner);
      const isAdopter = adopterId === userId;

      // 每个会话取最后一条消息 + 未读数（MVP 阶段允许这里的 N+1）
      const [lastMessage, unreadCount] = await Promise.all([
        this.messageModel
          .findOne({ conversationId: document._id })
          .sort({ createdAt: -1 })
          .select('content')
          .lean(),
        this.messageModel.countDocuments({
          conversationId: document._id,
          senderId: { $ne: me },
          readAt: null,
        }),
      ]);

      items.push({
        id: document.id,
        petId: String(pet?._id ?? ''),
        petName: pet?.name ?? '',
        adopterId,
        ownerId,
        counterpartId: isAdopter ? ownerId : adopterId,
        counterpartName: (isAdopter ? owner?.name : adopter?.name) ?? '',
        lastMessage: lastMessage?.content ?? '',
        lastMessageAt: new Date(
          document.lastMessageAt as unknown as string,
        ).toISOString(),
        unreadCount,
      });
    }

    return items;
  }
}
