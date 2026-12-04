import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../../domain/errors';
import PostRepository, {
  POST_REPOSITORY,
} from '../../../repositories/post.repository';
import PostInteractionRepository, {
  POST_INTERACTION_REPOSITORY,
} from '../../../repositories/post-interaction.repository';
import { PostInteractions } from '../../../dto/post.dto';
import NotificationService from '../../../services/notification.service';

type Input = { postId: string; liked: boolean };

/**
 * 点赞是幂等的：连续两次 liked=true 只会计一次。
 * 顺序：先写明细（唯一索引兜底）→ 再原子改计数，并发也不会重复计数。
 */
@Injectable()
export default class SetPostLike {
  constructor(
    @Inject(POST_REPOSITORY)
    private readonly postRepository: PostRepository,
    @Inject(POST_INTERACTION_REPOSITORY)
    private readonly interactionRepository: PostInteractionRepository,
    private readonly notificationService: NotificationService,
  ) {}

  async execute(
    { postId, liked }: Input,
    userId: string,
  ): Promise<PostInteractions> {
    const post = await this.postRepository.getById(postId);

    if (!post) {
      throw new NotFoundError('Post not found');
    }

    // changed=false 表示状态本来就是目标状态（重复点赞 / 重复取消）
    const changed = liked
      ? await this.interactionRepository.addLike(postId, userId)
      : await this.interactionRepository.removeLike(postId, userId);

    if (changed) {
      await this.postRepository.incrementStats(postId, {
        likes: liked ? 1 : -1,
      });

      if (liked) {
        await this.notificationService.notify('post_liked', {
          recipientId: post.authorId,
          actorId: userId,
          postId,
        });
      }
    }

    return this.snapshot(postId, userId, liked);
  }

  private async snapshot(
    postId: string,
    userId: string,
    liked: boolean,
  ): Promise<PostInteractions> {
    const [post, favorited] = await Promise.all([
      this.postRepository.getById(postId),
      this.interactionRepository.hasFavorited(postId, userId),
    ]);

    return {
      liked,
      favorited,
      likeCount: Math.max(post?.likeCount ?? 0, 0),
      favoriteCount: Math.max(post?.favoriteCount ?? 0, 0),
      commentCount: Math.max(post?.commentCount ?? 0, 0),
    };
  }
}
