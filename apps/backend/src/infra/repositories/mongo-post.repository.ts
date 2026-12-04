import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import Post from '../../core/domain/post/post';
import PostRepository from '../../core/application/repositories/post.repository';
import { MongoPost, PostDocument } from '../mongo/schemas/post.schema';

@Injectable()
export default class MongoPostRepository implements PostRepository {
  constructor(
    @InjectModel(MongoPost.name)
    private readonly postModel: Model<PostDocument>,
  ) {}

  async getById(id: string): Promise<Post | null> {
    if (!isValidObjectId(id)) return null;

    const document = await this.postModel.findById(id);

    if (!document) return null;

    return Post.create({
      id: document.id,
      authorId: document.authorId.toString(),
      content: document.content,
      images: document.images,
      createdAt: new Date(document.createdAt as unknown as string),
    });
  }

  async store(post: Post): Promise<{ id: string }> {
    if (post.id && isValidObjectId(post.id)) {
      await this.postModel.findByIdAndUpdate(post.id, {
        content: post.content,
        images: post.images,
      });

      return { id: post.id };
    }

    const document = await this.postModel.create({
      content: post.content,
      images: post.images,
      authorId: post.authorId,
    });

    return { id: document.id };
  }

  async remove(id: string): Promise<void> {
    if (!isValidObjectId(id)) return;

    await this.postModel.findByIdAndDelete(id);
  }
}
