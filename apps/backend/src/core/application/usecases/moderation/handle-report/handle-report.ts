import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import ReportRepository, {
  REPORT_REPOSITORY,
} from '../../../repositories/report.repository';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';

@Injectable()
export default class HandleReport {
  constructor(
    @Inject(REPORT_REPOSITORY)
    private readonly reportRepository: ReportRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
  ) {}

  async execute(reportId: string, userId: string) {
    const user = await this.userRepository.getById(userId);

    if (!user?.role?.isAdmin) {
      throw new UnauthorizedError('Only administrators can handle reports');
    }

    const report = await this.reportRepository.getById(reportId);

    if (!report) {
      throw new NotFoundError('Report not found');
    }

    report.handle();
    await this.reportRepository.store(report);

    return { id: report.id, status: report.status };
  }
}
