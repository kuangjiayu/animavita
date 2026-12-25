import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTimestampsConfig, Types } from 'mongoose';
import { MongoPost } from './post.schema';
import { MongoUser } from './user.schema';

@Schema({ timestamps: true, collection: 'notifications' })
export class MongoNotification {
  @Prop({
    required: true,
    type: Types.ObjectId,
    ref: MongoUser.name,
    index: true,
  })
  recipientId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  actorId: Types.ObjectId;

  @Prop({
    required: true,
    enum: ['post_liked', 'post_favorited', 'post_commented', 'comment_replied'],
  })
  type: string;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoPost.name })
  postId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, default: null })
  commentId: Types.ObjectId | null;

  @Prop({ default: false })
  read: boolean;
}

export type NotificationDocument = HydratedDocument<MongoNotification> &
  SchemaTimestampsConfig;

export const NotificationSchema =
  SchemaFactory.createForClass(MongoNotification);

NotificationSchema.index({ recipientId: 1, createdAt: -1 });
NotificationSchema.index({ recipientId: 1, read: 1 });

// 点赞/收藏去重：同一人对同一帖同一类型只保留一条（评论与回复不在此列）
NotificationSchema.index(
  { recipientId: 1, actorId: 1, postId: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: {
      type: { $in: ['post_liked', 'post_favorited'] },
    },
  },
);
