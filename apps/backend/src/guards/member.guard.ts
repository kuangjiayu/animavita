import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { JwtPayload } from '../auth/strategies/accessToken.strategy';
import UserRepository, {
  USER_REPOSITORY,
} from '../core/application/repositories/user.repository';

/**
 * 成员专属路由守卫：管理员只做审核，
 * 发布内容、点赞收藏、申请领养、发起会话、举报等一律拒绝。
 *
 * 放在路由层而不是每个用例里，是因为这些动作分散在多个 controller，
 * 集中一处可以避免漏掉某个入口（例如从管理后台跳到宠物详情后仍能点「立即沟通」）。
 */
@Injectable()
export class MemberGuard implements CanActivate {
  constructor(
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const payload = request.user as JwtPayload | undefined;

    const user = payload?.sub
      ? await this.userRepository.getById(payload.sub)
      : null;

    if (!user?.role?.isMember) {
      // 必须是 403 而不是 401：前端把带 token 的 401 当作「会话失效」，
      // 会刷新令牌并最终登出——管理员只是没权限，不该被踢回登录页。
      throw new ForbiddenException(
        '管理员账号仅用于审核，不能参与发布与互动',
      );
    }

    return true;
  }
}
