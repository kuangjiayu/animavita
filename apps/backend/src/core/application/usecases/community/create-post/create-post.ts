import { Inject, Injectable } from '@nestjs/common';
import Post from '../../../../domain/post/post';
import { NotFoundError } from '../../../../domain/errors';
import {
  CONTENT_MODERATION,
  ContentModerationProvider,
} from '../../../services/content-moderation.service';
import PostRepository, {
  POST_REPOSITORY,
} from '../../../repositories/post.repository';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';

export type CreatePostInput = {
  content: string;
  images?: string[];
};

@Injectable()
export default class CreatePost {
  constructor(
    @Inject(POST_REPOSITORY)
    private readonly postRepository: PostRepository,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
    @Inject(CONTENT_MODERATION)
    private readonly moderation: ContentModerationProvider,
  ) {}

  async execute(input: CreatePostInput, authorId: string) {
    const author = await this.userRepository.getById(authorId);

    if (!author) {
      throw new NotFoundError('User not found');
    }

    // 先过内容审核（文本 + 图片），再走领域规则
    await this.moderation.checkText(input.content);
    await this.moderation.checkImages(input.images ?? []);

    // 规则都在实体里：内容非空、不超过 2000 字、最多 9 张图
    const post = Post.create({
      authorId,
      content: input.content,
      images: input.images ?? [],
    });

    return this.postRepository.store(post);
  }
}
