export const ADMIN_MODERATION_DAO = 'ADMIN_MODERATION_DAO';

export type AdminPetRow = {
  id: string;
  name: string;
  breed: string;
  type: string;
  size: string;
  maturity: string;
  status: string;
  photo: string;
  photos: string[];
  ownerId: string;
  ownerName: string;
  createdAt: string;
};

export type AdminPostRow = {
  id: string;
  content: string;
  image: string;
  authorId: string;
  authorName: string;
  likeCount: number;
  commentCount: number;
  createdAt: string;
};

/**
 * 管理端读模型端口：只返回审核需要的字段，
 * 不为列表水合完整实体（实现在 infra/dao）。
 */
export default interface AdminModerationDao {
  listPets(query?: string, limit?: number): Promise<AdminPetRow[]>;
  listPosts(query?: string, limit?: number): Promise<AdminPostRow[]>;
}
