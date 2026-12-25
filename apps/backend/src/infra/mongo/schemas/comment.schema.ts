import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTimestampsConfig, Types } from 'mongoose';
import { MongoPost } from './post.schema';
import { MongoUser } from './user.schema';

@Schema({ timestamps: true, collection: 'comments' })
export class MongoComment {
  @Prop({
    required: true,
    type: Types.ObjectId,
    ref: MongoPost.name,
    index: true,
  })
  postId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  authorId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: MongoComment.name, default: null })
  parentId: Types.ObjectId | null;

  @Prop({ type: Types.ObjectId, ref: MongoComment.name, default: null })
  replyToId: Types.ObjectId | null;

  @Prop({ required: true })
  content: string;
}

export type CommentDocument = HydratedDocument<MongoComment> &
  SchemaTimestampsConfig;

export const CommentSchema = SchemaFactory.createForClass(MongoComment);
CommentSchema.index({ postId: 1, createdAt: 1 });
