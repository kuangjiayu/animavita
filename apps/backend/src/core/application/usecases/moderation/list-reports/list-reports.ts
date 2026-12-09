import { Inject, Injectable } from '@nestjs/common';
import { UnauthorizedError } from '../../../../domain/errors';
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

export type ReportDto = {
  id: string;
  targetType: 'post' | 'comment';
  targetId: string;
  reason: string;
  detail: string;
  reporterId: string;
  status: string;
  createdAt: string;
  /** 被举报内容的摘要，方便管理员快速判断（内容可能已被删除） */
  targetPreview: string;
  targetExists: boolean;
};

/** 举报列表：只有 admin 角色可用 */
@Injectable()
export default class ListReports {
  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: ReportRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(POST_REPOSITORY) private readonly postRepository: PostRepository,
    @Inject(COMMENT_REPOSITORY)
    private readonly commentRepository: CommentRepository,
  ) {}

  async execute(userId: string): Promise<ReportDto[]> {
    const user = await this.userRepository.getById(userId);

    if (!user?.role?.isAdmin) {
      throw new UnauthorizedError('Only administrators can review reports');
    }

    const reports = await this.reportRepository.listPending();

    const items: ReportDto[] = [];

    for (const report of reports) {
      const preview = await this.previewOf(report.targetType, report.targetId);

      items.push({
        id: report.id,
        targetType: report.targetType,
        targetId: report.targetId,
        reason: report.reason,
        detail: report.detail,
        reporterId: report.reporterId,
        status: report.status,
        createdAt: report.createdAt.toISOString(),
        targetPreview: preview.text,
        targetExists: preview.exists,
      });
    }

    return items;
  }

  private async previewOf(
    targetType: 'post' | 'comment',
    targetId: string,
  ): Promise<{ text: string; exists: boolean }> {
    const max = 60;

    if (targetType === 'comment') {
      const comment = await this.commentRepository.getById(targetId);

      return {
        exists: Boolean(comment),
        text: comment ? comment.content.slice(0, max) : '（评论已删除）',
      };
    }

    const post = await this.postRepository.getById(targetId);

    return {
      exists: Boolean(post),
      text: post ? post.content.slice(0, max) : '（帖子已删除）',
    };
  }
}
