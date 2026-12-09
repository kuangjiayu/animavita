import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundError,
  UnauthorizedError,
} from '../../../../domain/errors';
import ReportRepository, {
  REPORT_REPOSITORY,
} from '../../../repositories/report.repository';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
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

type Input = {
  reportId: string;
  action: 'remove' | 'dismiss';
};

/**
 * 处理举报：remove = 删除被举报内容（帖子连同评论/点赞/通知一起清理），
 * dismiss = 判定不违规、仅标记已处理。仅 admin 可调用。
 */
@Injectable()
export default class HandleReport {
  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: ReportRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(POST_REPOSITORY)
    private readonly postRepository: PostRepository,
    @Inject(COMMENT_REPOSITORY)
    private readonly commentRepository: CommentRepository,
    @Inject(POST_INTERACTION_REPOSITORY)
    private readonly interactionRepository: PostInteractionRepository,
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: NotificationRepository,
  ) {}

  async execute({ reportId, action }: Input, userId: string) {
    const user = await this.userRepository.getById(userId);

    if (!user?.role?.isAdmin) {
      throw new UnauthorizedError('Only administrators can handle reports');
    }

    const report = await this.reportRepository.getById(reportId);

    if (!report) {
      throw new NotFoundError('Report not found');
    }

    if (report.status === 'handled') {
      // 幂等：已处理过的举报再次提交时不再动内容，直接返回第一次的结果
      return {
        id: report.id,
        status: report.status,
        action: report.handledAction,
        handledAt: report.handledAt?.toISOString() ?? null,
      };
    }

    if (action === 'remove') {
      await this.removeContent(report.targetType, report.targetId);
    }

    report.handle(action);
    await this.reportRepository.store(report);

    return {
      id: report.id,
      status: report.status,
      action: report.handledAction,
      handledAt: report.handledAt?.toISOString() ?? null,
    };
  }

  private async removeContent(
    targetType: 'post' | 'comment',
    targetId: string,
  ) {
    if (targetType === 'comment') {
      const comment = await this.commentRepository.getById(targetId);

      if (comment) {
        await this.commentRepository.remove(comment.id);
        // 同步帖子上的评论计数
        await this.postRepository.incrementStats(comment.postId, {
          comments: -1,
        });
      }

      return;
    }

    const post = await this.postRepository.getById(targetId);

    if (!post) return;

    await Promise.all([
      this.commentRepository.removeByPost(post.id),
      this.interactionRepository.removeByPost(post.id),
      this.notificationRepository.removeByPost(post.id),
    ]);
    await this.postRepository.remove(post.id);
  }
}
