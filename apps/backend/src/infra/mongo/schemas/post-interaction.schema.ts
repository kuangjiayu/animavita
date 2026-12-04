import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTimestampsConfig, Types } from 'mongoose';
import { MongoPost } from './post.schema';
import { MongoUser } from './user.schema';

/**
 * 点赞记录。唯一索引 { postId, userId } 让「重复点赞」在数据库层就不可能发生，
 * 应用层因此可以把插入冲突当成「已经点过」，天然幂等。
 */
@Schema({ timestamps: true, collection: 'post_likes' })
export class MongoPostLike {
  @Prop({ required: true, type: Types.ObjectId, ref: MongoPost.name })
  postId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  userId: Types.ObjectId;
}

@Schema({ timestamps: true, collection: 'post_favorites' })
export class MongoPostFavorite {
  @Prop({ required: true, type: Types.ObjectId, ref: MongoPost.name })
  postId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  userId: Types.ObjectId;
}

export type PostLikeDocument = HydratedDocument<MongoPostLike> &
  SchemaTimestampsConfig;
export type PostFavoriteDocument = HydratedDocument<MongoPostFavorite> &
  SchemaTimestampsConfig;

export const PostLikeSchema = SchemaFactory.createForClass(MongoPostLike);
PostLikeSchema.index({ postId: 1, userId: 1 }, { unique: true });

export const PostFavoriteSchema =
  SchemaFactory.createForClass(MongoPostFavorite);
PostFavoriteSchema.index({ postId: 1, userId: 1 }, { unique: true });
