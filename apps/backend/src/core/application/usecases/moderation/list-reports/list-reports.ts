import { Inject, Injectable } from '@nestjs/common';
import { UnauthorizedError } from '../../../../domain/errors';
import ReportRepository, {
  REPORT_REPOSITORY,
} from '../../../repositories/report.repository';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';

export type ReportDto = {
  id: string;
  targetType: 'post' | 'comment';
  targetId: string;
  reason: string;
  detail: string;
  reporterId: string;
  status: string;
  createdAt: string;
};

/** 举报列表与处理：只有 admin 角色可用（v2 不做管理后台，仅保留接口） */
@Injectable()
export default class ListReports {
  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: ReportRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
  ) {}

  async execute(userId: string): Promise<ReportDto[]> {
    const user = await this.userRepository.getById(userId);

    if (!user?.role?.isAdmin) {
      throw new UnauthorizedError('Only administrators can review reports');
    }

    const reports = await this.reportRepository.listPending();

    return reports.map((report) => ({
      id: report.id,
      targetType: report.targetType,
      targetId: report.targetId,
      reason: report.reason,
      detail: report.detail,
      reporterId: report.reporterId,
      status: report.status,
      createdAt: report.createdAt.toISOString(),
    }));
  }
}
