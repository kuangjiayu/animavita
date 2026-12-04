import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../../domain/errors';
import PostRepository, {
  POST_REPOSITORY,
} from '../../../repositories/post.repository';
import PostInteractionRepository, {
  POST_INTERACTION_REPOSITORY,
} from '../../../repositories/post-interaction.repository';
import { PostInteractions } from '../../../dto/post.dto';

/** 详情页要知道「我点过赞/收藏没有」，这两个标记和帖子本身一样重要 */
@Injectable()
export default class GetPostInteractions {
  constructor(
    @Inject(POST_REPOSITORY)
    private readonly postRepository: PostRepository,
    @Inject(POST_INTERACTION_REPOSITORY)
    private readonly interactionRepository: PostInteractionRepository,
  ) {}

  async execute(postId: string, userId: string): Promise<PostInteractions> {
    const post = await this.postRepository.getById(postId);

    if (!post) {
      throw new NotFoundError('Post not found');
    }

    const [liked, favorited] = await Promise.all([
      this.interactionRepository.hasLiked(postId, userId),
      this.interactionRepository.hasFavorited(postId, userId),
    ]);

    return {
      liked,
      favorited,
      likeCount: Math.max(post.likeCount, 0),
      favoriteCount: Math.max(post.favoriteCount, 0),
      commentCount: Math.max(post.commentCount, 0),
    };
  }
}
