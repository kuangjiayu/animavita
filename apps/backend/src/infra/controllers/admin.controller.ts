import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtPayload } from '../../auth/strategies/accessToken.strategy';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import ListModerationTargets from '../../core/application/usecases/moderation/list-moderation-targets/list-moderation-targets';

/**
 * 管理端审核列表。仅 admin 可用（校验在 usecase 里）。
 * GET /admin/pets?q=&limit=   宠物（可下架）
 * GET /admin/posts?q=&limit=  社区帖子（可删除）
 */
@Controller('api/v1/admin')
@UseGuards(AccessTokenGuard)
export class AdminController {
  constructor(private readonly listModerationTargets: ListModerationTargets) {}

  @Get('pets')
  async pets(
    @User() { sub }: JwtPayload,
    @Query('q') query?: string,
    @Query('limit') limit?: string,
  ) {
    return this.listModerationTargets.pets(sub, {
      query,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get('posts')
  async posts(
    @User() { sub }: JwtPayload,
    @Query('q') query?: string,
    @Query('limit') limit?: string,
  ) {
    return this.listModerationTargets.posts(sub, {
      query,
      limit: limit ? Number(limit) : undefined,
    });
  }
}
