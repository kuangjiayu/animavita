import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import Comment from '../../core/domain/comment/comment';
import CommentRepository from '../../core/application/repositories/comment.repository';
import { CommentDocument, MongoComment } from '../mongo/schemas/comment.schema';

@Injectable()
export default class MongoCommentRepository implements CommentRepository {
  constructor(
    @InjectModel(MongoComment.name)
    private readonly commentModel: Model<CommentDocument>,
  ) {}

  async getById(id: string): Promise<Comment | null> {
    if (!isValidObjectId(id)) return null;

    const document = await this.commentModel.findById(id);

    if (!document) return null;

    return Comment.create({
      id: document.id,
      postId: document.postId.toString(),
      authorId: document.authorId.toString(),
      content: document.content,
      parentId: document.parentId ? document.parentId.toString() : undefined,
      replyToId: document.replyToId ? document.replyToId.toString() : undefined,
      createdAt: new Date(document.createdAt as unknown as string),
    });
  }

  async store(comment: Comment): Promise<{ id: string }> {
    const document = await this.commentModel.create({
      postId: comment.postId,
      authorId: comment.authorId,
      content: comment.content,
      parentId: comment.parentId ?? null,
      replyToId: comment.replyToId ?? null,
    });

    return { id: document.id };
  }

  async removeByPost(postId: string): Promise<void> {
    if (!isValidObjectId(postId)) return;

    await this.commentModel.deleteMany({ postId });
  }

  async remove(id: string): Promise<void> {
    if (!isValidObjectId(id)) return;

    await this.commentModel.findByIdAndDelete(id);
  }
}
