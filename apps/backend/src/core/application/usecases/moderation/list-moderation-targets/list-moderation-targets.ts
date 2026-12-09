import { Inject, Injectable } from '@nestjs/common';
import { UnauthorizedError } from '../../../../domain/errors';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import AdminModerationDao, {
  ADMIN_MODERATION_DAO,
} from '../../../dao/admin-moderation.dao';

type Input = {
  query?: string;
  limit?: number;
};

/**
 * 管理端读接口的访问控制集中在这里：
 * 只有 admin 角色能看审核列表（控制器只负责路由）。
 */
@Injectable()
export default class ListModerationTargets {
  constructor(
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(ADMIN_MODERATION_DAO)
    private readonly adminDao: AdminModerationDao,
  ) {}

  private async assertAdmin(userId: string) {
    const user = await this.userRepository.getById(userId);

    if (!user?.role?.isAdmin) {
      throw new UnauthorizedError('Only administrators can review content');
    }
  }

  async pets(userId: string, { query, limit }: Input = {}) {
    await this.assertAdmin(userId);
    return this.adminDao.listPets(query, limit ?? 30);
  }

  async posts(userId: string, { query, limit }: Input = {}) {
    await this.assertAdmin(userId);
    return this.adminDao.listPosts(query, limit ?? 30);
  }
}
