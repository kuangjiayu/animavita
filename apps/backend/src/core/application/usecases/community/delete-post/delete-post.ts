import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import PostRepository, {
  POST_REPOSITORY,
} from '../../../repositories/post.repository';
import CommentRepository, {
  COMMENT_REPOSITORY,
} from '../../../repositories/comment.repository';
import PostInteractionRepository, {
  POST_INTERACTION_REPOSITORY,
} from '../../../repositories/post-interaction.repository';
import NotificationRepository, {
  NOTIFICATION_REPOSITORY,
} from '../../../repositories/notification.repository';

@Injectable()
export default class DeletePost {
  constructor(
    @Inject(POST_REPOSITORY)
    private readonly postRepository: PostRepository,
    @Inject(COMMENT_REPOSITORY)
    private readonly commentRepository: CommentRepository,
    @Inject(POST_INTERACTION_REPOSITORY)
    private readonly interactionRepository: PostInteractionRepository,
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: NotificationRepository,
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

    // 级联清理，避免留下指向已删帖子的孤儿评论与互动记录
    await Promise.all([
      this.commentRepository.removeByPost(post.id),
      this.interactionRepository.removeByPost(post.id),
      this.notificationRepository.removeByPost(post.id),
    ]);

    await this.postRepository.remove(post.id);
  }
}
