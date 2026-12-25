import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import Conversation from '../../core/domain/chat/conversation';
import ConversationRepository from '../../core/application/repositories/chat.repository';
import {
  ConversationDocument,
  MessageDocument,
  MongoConversation,
  MongoMessage,
} from '../mongo/schemas/chat.schema';

@Injectable()
export default class MongoConversationRepository
  implements ConversationRepository
{
  constructor(
    @InjectModel(MongoConversation.name)
    private readonly conversationModel: Model<ConversationDocument>,
    @InjectModel(MongoMessage.name)
    private readonly messageModel: Model<MessageDocument>,
  ) {}

  private toEntity(document: ConversationDocument): Conversation {
    return Conversation.create({
      id: document.id,
      petId: document.petId.toString(),
      adopterId: document.adopterId.toString(),
      ownerId: document.ownerId.toString(),
      lastMessageAt: new Date(document.lastMessageAt as unknown as string),
      createdAt: new Date(document.createdAt as unknown as string),
    });
  }

  async getById(id: string): Promise<Conversation | null> {
    if (!isValidObjectId(id)) return null;

    const document = await this.conversationModel.findById(id);

    return document ? this.toEntity(document) : null;
  }

  async findByPetAndAdopter(
    petId: string,
    adopterId: string,
  ): Promise<Conversation | null> {
    if (!isValidObjectId(petId) || !isValidObjectId(adopterId)) return null;

    const document = await this.conversationModel.findOne({
      petId: new Types.ObjectId(petId),
      adopterId: new Types.ObjectId(adopterId),
    });

    return document ? this.toEntity(document) : null;
  }

  async store(conversation: Conversation): Promise<{ id: string }> {
    if (conversation.id && isValidObjectId(conversation.id)) {
      const document = await this.conversationModel.findByIdAndUpdate(
        conversation.id,
        { lastMessageAt: conversation.lastMessageAt },
        { new: true },
      );

      return { id: document?.id ?? conversation.id };
    }

    try {
      const document = await this.conversationModel.create({
        petId: new Types.ObjectId(conversation.petId),
        adopterId: new Types.ObjectId(conversation.adopterId),
        ownerId: new Types.ObjectId(conversation.ownerId),
        lastMessageAt: conversation.lastMessageAt,
      });

      return { id: document.id };
    } catch (error) {
      // 并发创建同一会话时唯一索引会拦住第二次，返回已存在的那个
      if ((error as { code?: number }).code === 11000) {
        const existing = await this.conversationModel.findOne({
          petId: new Types.ObjectId(conversation.petId),
          adopterId: new Types.ObjectId(conversation.adopterId),
        });

        if (existing) return { id: existing.id };
      }

      throw error;
    }
  }

  async touch(conversationId: string): Promise<void> {
    if (!isValidObjectId(conversationId)) return;

    await this.conversationModel.findByIdAndUpdate(
      new Types.ObjectId(conversationId),
      {
        lastMessageAt: new Date(),
      },
    );
  }

  async countUnread(conversationId: string, userId: string): Promise<number> {
    if (!isValidObjectId(conversationId) || !isValidObjectId(userId)) return 0;

    return this.messageModel.countDocuments({
      conversationId: new Types.ObjectId(conversationId),
      senderId: { $ne: new Types.ObjectId(userId) },
      readAt: null,
    });
  }

  async markRead(conversationId: string, userId: string): Promise<void> {
    if (!isValidObjectId(conversationId) || !isValidObjectId(userId)) return;

    await this.messageModel.updateMany(
      {
        conversationId: new Types.ObjectId(conversationId),
        senderId: { $ne: new Types.ObjectId(userId) },
        readAt: null,
      },
      { $set: { readAt: new Date() } },
    );
  }
}
