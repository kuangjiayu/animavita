import { EntityError } from '../errors';

export const MAX_COMMENT_LENGTH = 500;

type Attributes = {
  id?: string;
  postId: string;
  authorId: string;
  content: string;
  parentId?: string;
  replyToId?: string;
  createdAt?: Date;
};

/** 帖子下的评论：平铺，不嵌套回复 */
export default class Comment {
  readonly id: string;
  readonly postId: string;
  readonly authorId: string;
  readonly content: string;
  readonly parentId?: string;
  readonly replyToId?: string;
  readonly createdAt: Date;

  private constructor(attributes: Attributes) {
    this.id = attributes.id ?? '';
    this.postId = attributes.postId;
    this.authorId = attributes.authorId;
    this.createdAt = attributes.createdAt ?? new Date();
    this.parentId = attributes.parentId;
    this.replyToId = attributes.replyToId;
    this.content = Comment.validate(attributes.content);
  }

  private static validate(content: string): string {
    const trimmed = (content ?? '').trim();

    if (!trimmed) {
      throw new EntityError('Comment cannot be empty');
    }

    if (trimmed.length > MAX_COMMENT_LENGTH) {
      throw new EntityError(
        `Comment cannot exceed ${MAX_COMMENT_LENGTH} characters`,
      );
    }

    return trimmed;
  }

  static create(attributes: Attributes): Comment {
    return new Comment(attributes);
  }
}
