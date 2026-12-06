import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTimestampsConfig, Types } from 'mongoose';
import { MongoPet } from './pet.schema';
import { MongoUser } from './user.schema';

@Schema({ timestamps: true, collection: 'conversations' })
export class MongoConversation {
  @Prop({ required: true, type: Types.ObjectId, ref: MongoPet.name })
  petId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  adopterId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  ownerId: Types.ObjectId;

  @Prop({ default: () => new Date() })
  lastMessageAt: Date;
}

@Schema({ timestamps: true, collection: 'messages' })
export class MongoMessage {
  @Prop({ required: true, type: Types.ObjectId, ref: MongoConversation.name })
  conversationId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  senderId: Types.ObjectId;

  @Prop({ required: true })
  content: string;

  @Prop({ type: Date, default: null })
  readAt: Date | null;
}

export type ConversationDocument = HydratedDocument<MongoConversation> &
  SchemaTimestampsConfig;
export type MessageDocument = HydratedDocument<MongoMessage> &
  SchemaTimestampsConfig;

export const ConversationSchema =
  SchemaFactory.createForClass(MongoConversation);
// 同一宠物、同一领养人只允许一个会话
ConversationSchema.index({ petId: 1, adopterId: 1 }, { unique: true });
ConversationSchema.index({ ownerId: 1, lastMessageAt: -1 });
ConversationSchema.index({ adopterId: 1, lastMessageAt: -1 });

export const MessageSchema = SchemaFactory.createForClass(MongoMessage);
MessageSchema.index({ conversationId: 1, createdAt: -1 });
