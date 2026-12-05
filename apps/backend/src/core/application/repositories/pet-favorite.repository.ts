export const PET_FAVORITE_REPOSITORY = 'PET_FAVORITE_REPOSITORY';

/** 领养人收藏的宠物；{ userId, petId } 唯一，重复操作天然幂等 */
export default interface PetFavoriteRepository {
  /** 返回 true 表示这次真的插入了 */
  add(userId: string, petId: string): Promise<boolean>;
  remove(userId: string, petId: string): Promise<boolean>;
  exists(userId: string, petId: string): Promise<boolean>;
  listPetIds(userId: string): Promise<string[]>;
}
