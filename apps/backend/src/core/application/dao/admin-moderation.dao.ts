import type { AdminPetRow, AdminPostRow } from '@animavita/types';

export const ADMIN_MODERATION_DAO = 'ADMIN_MODERATION_DAO';

export type { AdminPetRow, AdminPostRow } from '@animavita/types';

/**
 * 管理端读模型端口：只返回审核需要的字段，
 * 不为列表水合完整实体（实现在 infra/dao）。
 */
export default interface AdminModerationDao {
  listPets(query?: string, limit?: number): Promise<AdminPetRow[]>;
  listPosts(query?: string, limit?: number): Promise<AdminPostRow[]>;
}
