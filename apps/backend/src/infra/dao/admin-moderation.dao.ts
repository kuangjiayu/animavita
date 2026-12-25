import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MongoPet, PetDocument } from '../mongo/schemas/pet.schema';
import { MongoPost, PostDocument } from '../mongo/schemas/post.schema';
import { MongoUser, UserDocument } from '../mongo/schemas/user.schema';
import AdminModerationDao, {
  AdminPetRow,
  AdminPostRow,
} from '../../core/application/dao/admin-moderation.dao';

/**
 * 管理端读模型：直接查集合并拼上作者名，
 * 只返回审核需要的字段，不为了列表去水合完整实体。
 */
@Injectable()
export default class MongoAdminModerationDao implements AdminModerationDao {
  constructor(
    @InjectModel(MongoPet.name) private readonly petModel: Model<PetDocument>,
    @InjectModel(MongoPost.name)
    private readonly postModel: Model<PostDocument>,
    @InjectModel(MongoUser.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async listPets(query?: string, limit = 30): Promise<AdminPetRow[]> {
    const filter: Record<string, unknown> = {};

    if (query?.trim()) {
      const regex = new RegExp(query.trim(), 'i');
      filter.$or = [{ name: regex }, { breed: regex }, { observations: regex }];
    }

    const pets = await this.petModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const ownerIds = [
      ...new Set(pets.map((pet) => pet.user?.toString()).filter(Boolean)),
    ];
    const owners = await this.userModel
      .find({ _id: { $in: ownerIds.map((id) => new Types.ObjectId(id)) } })
      .lean();
    const ownerNames = new Map(
      owners.map((owner) => [owner._id.toString(), owner.name]),
    );

    return pets.map((pet) => ({
      id: pet._id.toString(),
      name: pet.name,
      breed: pet.breed,
      // 只读列表直接复用宠物卡片，所以把卡片需要的字段一并带上
      type: pet.type,
      size: pet.size,
      maturity: pet.maturity,
      status: pet.status ?? 'available',
      photo: pet.photos?.[0] ?? '',
      photos: pet.photos ?? [],
      ownerId: pet.user?.toString() ?? '',
      ownerName: ownerNames.get(pet.user?.toString() ?? '') ?? '未知用户',
      createdAt: new Date(pet.createdAt as unknown as string).toISOString(),
    }));
  }

  async listPosts(query?: string, limit = 30): Promise<AdminPostRow[]> {
    const filter: Record<string, unknown> = {};

    if (query?.trim()) {
      filter.content = new RegExp(query.trim(), 'i');
    }

    const posts = await this.postModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const authorIds = [
      ...new Set(
        posts.map((post) => post.authorId?.toString()).filter(Boolean),
      ),
    ];
    const authors = await this.userModel
      .find({ _id: { $in: authorIds.map((id) => new Types.ObjectId(id)) } })
      .lean();
    const authorNames = new Map(
      authors.map((author) => [author._id.toString(), author.name]),
    );

    return posts.map((post) => ({
      id: post._id.toString(),
      content: post.content,
      image: post.images?.[0] ?? '',
      authorId: post.authorId?.toString() ?? '',
      authorName: authorNames.get(post.authorId?.toString() ?? '') ?? '匿名',
      likeCount: post.likeCount ?? 0,
      commentCount: post.commentCount ?? 0,
      createdAt: new Date(post.createdAt as unknown as string).toISOString(),
    }));
  }
}
