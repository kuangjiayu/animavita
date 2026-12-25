import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { PostDao, ListPostsInput } from '../../core/application/dao/post.dao';
import { PostDto, PostFeed } from '../../core/application/dto/post.dto';
import { MongoPost, PostDocument } from '../mongo/schemas/post.schema';

type PopulatedAuthor = { _id: unknown; name?: string };

@Injectable()
export default class MongoPostDao implements PostDao {
  constructor(
    @InjectModel(MongoPost.name)
    private readonly postModel: Model<PostDocument>,
  ) {}

  private toDto(document: PostDocument): PostDto {
    const author = document.authorId as unknown as PopulatedAuthor;

    return {
      id: document.id,
      authorId: String(author?._id ?? author),
      authorName: author?.name ?? '',
      content: document.content,
      images: document.images ?? [],
      likeCount: document.likeCount ?? 0,
      favoriteCount: document.favoriteCount ?? 0,
      commentCount: document.commentCount ?? 0,
      createdAt: new Date(
        document.createdAt as unknown as string,
      ).toISOString(),
    };
  }

  async list({ cursor, limit = 12 }: ListPostsInput): Promise<PostFeed> {
    const filter: Record<string, unknown> = {};

    // 游标分页：取比上一页最后一条更早的，避免 offset 漂移
    if (cursor) {
      const before = new Date(cursor);

      if (!Number.isNaN(before.getTime())) {
        filter.createdAt = { $lt: before };
      }
    }

    const documents = await this.postModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(limit + 1)
      .populate('authorId', 'name')
      .exec();

    const hasMore = documents.length > limit;
    const page = hasMore ? documents.slice(0, limit) : documents;
    const last = page[page.length - 1];

    return {
      items: page.map((document) => this.toDto(document)),
      nextCursor:
        hasMore && last
          ? new Date(last.createdAt as unknown as string).toISOString()
          : null,
    };
  }

  async getByIds(ids: string[]): Promise<PostDto[]> {
    const valid = ids.filter((id) => isValidObjectId(id));

    if (valid.length === 0) return [];

    const documents = await this.postModel
      .find({ _id: { $in: valid } })
      .populate('authorId', 'name')
      .exec();

    const byId = new Map(documents.map((document) => [document.id, document]));

    // 保持「点赞/收藏」时的顺序
    return ids
      .map((id) => byId.get(id))
      .filter((document) => Boolean(document))
      .map((document) => this.toDto(document));
  }

  async getById(id: string): Promise<PostDto | null> {
    if (!isValidObjectId(id)) return null;

    const document = await this.postModel
      .findById(id)
      .populate('authorId', 'name')
      .exec();

    return document ? this.toDto(document) : null;
  }
}
