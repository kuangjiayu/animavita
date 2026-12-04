import { EntityError } from '../errors';

export const MAX_IMAGES = 9;
export const MAX_CONTENT_LENGTH = 2000;

type Attributes = {
  id?: string;
  authorId: string;
  content: string;
  images?: string[];
  likeCount?: number;
  favoriteCount?: number;
  commentCount?: number;
  createdAt?: Date;
};

/**
 * 社区帖子：一篇图文。
 * 帖子只由作者删除，不可编辑——编辑会让已经参与讨论的人看到不同的内容。
 */
export default class Post {
  readonly id: string;
  readonly authorId: string;
  readonly createdAt: Date;
  readonly likeCount: number;
  readonly favoriteCount: number;
  readonly commentCount: number;
  private _content: string;
  private _images: string[];

  private constructor(attributes: Attributes) {
    this.id = attributes.id ?? '';
    this.authorId = attributes.authorId;
    this.createdAt = attributes.createdAt ?? new Date();
    this.likeCount = attributes.likeCount ?? 0;
    this.favoriteCount = attributes.favoriteCount ?? 0;
    this.commentCount = attributes.commentCount ?? 0;
    this._content = Post.validateContent(attributes.content);
    this._images = Post.validateImages(attributes.images ?? []);
  }

  private static validateContent(content: string): string {
    const trimmed = (content ?? '').trim();

    if (!trimmed) {
      throw new EntityError('Post content cannot be empty');
    }

    if (trimmed.length > MAX_CONTENT_LENGTH) {
      throw new EntityError(
        `Post content cannot exceed ${MAX_CONTENT_LENGTH} characters`,
      );
    }

    return trimmed;
  }

  private static validateImages(images: string[]): string[] {
    if (images.length > MAX_IMAGES) {
      throw new EntityError(`A post can have at most ${MAX_IMAGES} images`);
    }

    for (const image of images) {
      if (typeof image !== 'string' || !image.trim()) {
        throw new EntityError('Image urls cannot be empty');
      }
    }

    return images;
  }

  get content(): string {
    return this._content;
  }

  get images(): string[] {
    return [...this._images];
  }

  static create(attributes: Attributes): Post {
    return new Post(attributes);
  }
}
