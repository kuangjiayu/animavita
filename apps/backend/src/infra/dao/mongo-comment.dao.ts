import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CommentDao } from '../../core/application/dao/comment.dao';
import { CommentDto } from '../../core/application/dto/comment.dto';
import { CommentDocument, MongoComment } from '../mongo/schemas/comment.schema';

type PopulatedAuthor = { _id: unknown; name?: string };

@Injectable()
export default class MongoCommentDao implements CommentDao {
  constructor(
    @InjectModel(MongoComment.name)
    private readonly commentModel: Model<CommentDocument>,
  ) {}

  async listByPost(postId: string): Promise<CommentDto[]> {
    if (!isValidObjectId(postId)) return [];

    const documents = await this.commentModel
      .find({ postId })
      .sort({ createdAt: 1 })
      .populate('authorId', 'name')
      .exec();

    const rows = documents.map((document) => {
      const author = document.authorId as unknown as PopulatedAuthor;

      return {
        id: document.id,
        postId: document.postId.toString(),
        authorId: String(author?._id ?? author),
        authorName: author?.name ?? '',
        content: document.content,
        parentId: document.parentId ? document.parentId.toString() : null,
        replyToId: document.replyToId ? document.replyToId.toString() : null,
        createdAt: new Date(
          document.createdAt as unknown as string,
        ).toISOString(),
      };
    });

    // 父评论与被回复评论都在同一帖子里，直接在内存里查作者名，避免再打库
    const authorByCommentId = new Map(
      rows.map((row) => [row.id, row.authorName]),
    );

    return rows.map((row) => ({
      ...row,
      parentAuthorName: row.parentId
        ? authorByCommentId.get(row.parentId) ?? null
        : null,
      replyToAuthorName: row.replyToId
        ? authorByCommentId.get(row.replyToId) ?? null
        : null,
    }));
  }
}
