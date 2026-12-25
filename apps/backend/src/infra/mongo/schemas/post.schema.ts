import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTimestampsConfig, Types } from 'mongoose';
import { MongoUser } from './user.schema';

@Schema({ timestamps: true, collection: 'posts' })
export class MongoPost {
  @Prop({ required: true })
  content: string;

  @Prop({ type: [String], default: [] })
  images: string[];

  @Prop({
    required: true,
    type: Types.ObjectId,
    ref: MongoUser.name,
    index: true,
  })
  authorId: Types.ObjectId;

  @Prop({ default: 0 })
  likeCount: number;

  @Prop({ default: 0 })
  favoriteCount: number;

  @Prop({ default: 0 })
  commentCount: number;
}

export type PostDocument = HydratedDocument<MongoPost> & SchemaTimestampsConfig;

// 信息流按创建时间倒序翻页
export const PostSchema = SchemaFactory.createForClass(MongoPost);
PostSchema.index({ createdAt: -1 });
