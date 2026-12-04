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

/** 收藏与点赞同构，直接复用点赞用例的幂等逻辑 */
@Injectable()
export default class SetPostFavorite {
  constructor(
    @Inject(POST_REPOSITORY)
    private readonly postRepository: PostRepository,
    @Inject(POST_INTERACTION_REPOSITORY)
    private readonly interactionRepository: PostInteractionRepository,
    private readonly notificationService: NotificationService,
  ) {}

  async execute(
    { postId, favorited }: { postId: string; favorited: boolean },
    userId: string,
  ): Promise<PostInteractions> {
    const post = await this.postRepository.getById(postId);

    if (!post) {
      throw new NotFoundError('Post not found');
    }

    const changed = favorited
      ? await this.interactionRepository.addFavorite(postId, userId)
      : await this.interactionRepository.removeFavorite(postId, userId);

    if (changed) {
      await this.postRepository.incrementStats(postId, {
        favorites: favorited ? 1 : -1,
      });

      if (favorited) {
        await this.notificationService.notify('post_favorited', {
          recipientId: post.authorId,
          actorId: userId,
          postId,
        });
      }
    }

    const [liked, refreshed] = await Promise.all([
      this.interactionRepository.hasLiked(postId, userId),
      this.postRepository.getById(postId),
    ]);

    return {
      liked,
      favorited,
      likeCount: Math.max(refreshed?.likeCount ?? 0, 0),
      favoriteCount: Math.max(refreshed?.favoriteCount ?? 0, 0),
      commentCount: Math.max(refreshed?.commentCount ?? 0, 0),
    };
  }
}
