import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import PostRepository, {
  POST_REPOSITORY,
} from '../../../repositories/post.repository';

@Injectable()
export default class DeletePost {
  constructor(
    @Inject(POST_REPOSITORY)
    private readonly postRepository: PostRepository,
  ) {}

  async execute(postId: string, authorId: string) {
    const post = await this.postRepository.getById(postId);

    if (!post) {
      throw new NotFoundError('Post not found');
    }

    // 只有作者能删：别人的帖子对你是只读的
    if (post.authorId !== authorId) {
      throw new UnauthorizedError("You're not authorized to delete this post");
    }

    await this.postRepository.remove(post.id);
  }
}
