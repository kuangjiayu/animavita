import { Inject, Injectable } from '@nestjs/common';
import Report from '../../../../domain/report/report';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import ReportRepository, {
  REPORT_REPOSITORY,
} from '../../../repositories/report.repository';
import PostRepository, {
  POST_REPOSITORY,
} from '../../../repositories/post.repository';
import CommentRepository, {
  COMMENT_REPOSITORY,
} from '../../../repositories/comment.repository';

type Input = {
  targetType: 'post' | 'comment';
  targetId: string;
  reason: 'spam' | 'abuse' | 'illegal' | 'other';
  detail?: string;
};

@Injectable()
export default class CreateReport {
  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: ReportRepository,
    @Inject(POST_REPOSITORY)
    private readonly postRepository: PostRepository,
    @Inject(COMMENT_REPOSITORY)
    private readonly commentRepository: CommentRepository,
  ) {}

  async execute(input: Input, reporterId: string) {
    // 举报目标是真实存在的才有意义，同时避免伪造 id 塞垃圾数据
    if (input.targetType === 'post') {
      const post = await this.postRepository.getById(input.targetId);

      if (!post) throw new NotFoundError('Post not found');
      if (post.authorId === reporterId) {
        throw new UnauthorizedError('You cannot report your own post');
      }
    } else {
      const comment = await this.commentRepository.getById(input.targetId);

      if (!comment) throw new NotFoundError('Comment not found');
      if (comment.authorId === reporterId) {
        throw new UnauthorizedError('You cannot report your own comment');
      }
    }

    const report = Report.create({
      reporterId,
      targetType: input.targetType,
      targetId: input.targetId,
      reason: input.reason,
      detail: input.detail,
    });

    return this.reportRepository.store(report);
  }
}
