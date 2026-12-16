import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtPayload } from '../../auth/strategies/accessToken.strategy';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import { MemberGuard } from '../../guards/member.guard';
import CreateReport from '../../core/application/usecases/moderation/create-report/create-report';
import ListReports from '../../core/application/usecases/moderation/list-reports/list-reports';
import HandleReport from '../../core/application/usecases/moderation/handle-report/handle-report';

type CreateReportBody = {
  targetType: 'post' | 'comment';
  targetId: string;
  reason: 'spam' | 'abuse' | 'illegal' | 'other';
  detail?: string;
};

@Controller('api/v1/reports')
@UseGuards(AccessTokenGuard)
export class ReportsController {
  constructor(
    private readonly createReport: CreateReport,
    private readonly listReports: ListReports,
    private readonly handleReport: HandleReport,
  ) {}

  @Post()
  @UseGuards(MemberGuard)
  async create(@Body() body: CreateReportBody, @User() { sub }: JwtPayload) {
    return this.createReport.execute(body, sub);
  }

  /** 管理端：查看全部举报（待处理在前，处理过的保留；需要 admin 角色） */
  @Get()
  async list(@User() { sub }: JwtPayload) {
    return this.listReports.execute(sub);
  }

  /** 顶栏「管理」小红点：只返回待处理数量 */
  @Get('pending-count')
  async pendingCount(@User() { sub }: JwtPayload) {
    return { count: await this.listReports.pendingCount(sub) };
  }

  /** action: remove = 删除被举报内容，dismiss = 判定不违规 */
  @Patch(':id/handle')
  async handle(
    @Param('id') id: string,
    @Body() body: { action?: 'remove' | 'dismiss' },
    @User() { sub }: JwtPayload,
  ) {
    return this.handleReport.execute(
      { reportId: id, action: body?.action ?? 'dismiss' },
      sub,
    );
  }
}
