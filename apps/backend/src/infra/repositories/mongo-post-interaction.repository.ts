import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import PostInteractionRepository from '../../core/application/repositories/post-interaction.repository';
import {
  MongoPostFavorite,
  MongoPostLike,
  PostFavoriteDocument,
  PostLikeDocument,
} from '../mongo/schemas/post-interaction.schema';

@Injectable()
export default class MongoPostInteractionRepository
  implements PostInteractionRepository
{
  constructor(
    @InjectModel(MongoPostLike.name)
    private readonly likeModel: Model<PostLikeDocument>,
    @InjectModel(MongoPostFavorite.name)
    private readonly favoriteModel: Model<PostFavoriteDocument>,
  ) {}

  private ids(postId: string, userId: string) {
    return {
      postId: new Types.ObjectId(postId),
      userId: new Types.ObjectId(userId),
    };
  }

  /** 插入成功返回 true；撞唯一索引说明之前点过，返回 false */
  private async insert(
    model: Model<PostLikeDocument | PostFavoriteDocument>,
    postId: string,
    userId: string,
  ): Promise<boolean> {
    if (!isValidObjectId(postId) || !isValidObjectId(userId)) return false;

    try {
      await model.create(this.ids(postId, userId));
      return true;
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        return false;
      }

      throw error;
    }
  }

  private async remove(
    model: Model<PostLikeDocument | PostFavoriteDocument>,
    postId: string,
    userId: string,
  ): Promise<boolean> {
    if (!isValidObjectId(postId) || !isValidObjectId(userId)) return false;

    const result = await model.deleteOne(this.ids(postId, userId));

    return result.deletedCount === 1;
  }

  private async exists(
    model: Model<PostLikeDocument | PostFavoriteDocument>,
    postId: string,
    userId: string,
  ): Promise<boolean> {
    if (!isValidObjectId(postId) || !isValidObjectId(userId)) return false;

    const found = await model.exists(this.ids(postId, userId));

    return Boolean(found);
  }

  addLike(postId: string, userId: string) {
    return this.insert(this.likeModel, postId, userId);
  }

  removeLike(postId: string, userId: string) {
    return this.remove(this.likeModel, postId, userId);
  }

  addFavorite(postId: string, userId: string) {
    return this.insert(this.favoriteModel, postId, userId);
  }

  removeFavorite(postId: string, userId: string) {
    return this.remove(this.favoriteModel, postId, userId);
  }

  async removeByPost(postId: string): Promise<void> {
    if (!isValidObjectId(postId)) return;

    const filter = { postId: new Types.ObjectId(postId) };
    await Promise.all([
      this.likeModel.deleteMany(filter),
      this.favoriteModel.deleteMany(filter),
    ]);
  }

  private async listPostIds(
    model: Model<PostLikeDocument | PostFavoriteDocument>,
    userId: string,
  ): Promise<string[]> {
    if (!isValidObjectId(userId)) return [];

    const documents = await model
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .select('postId')
      .lean();

    return documents.map((document) => document.postId.toString());
  }

  listLikedPostIds(userId: string) {
    return this.listPostIds(this.likeModel, userId);
  }

  listFavoritedPostIds(userId: string) {
    return this.listPostIds(this.favoriteModel, userId);
  }

  hasLiked(postId: string, userId: string) {
    return this.exists(this.likeModel, postId, userId);
  }

  hasFavorited(postId: string, userId: string) {
    return this.exists(this.favoriteModel, postId, userId);
  }
}
