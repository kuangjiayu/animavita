import FollowUp from '../../domain/follow-up/follow-up';

export const FOLLOW_UP_REPOSITORY = 'FOLLOW_UP_REPOSITORY';

export default interface FollowUpRepository {
  getById(id: string): Promise<FollowUp | null>;
  store(followUp: FollowUp): Promise<{ id: string }>;
  /** 批量创建（领养成功时一次生成 7/30/90 天） */
  storeMany(followUps: FollowUp[]): Promise<void>;
  listByAdopter(adopterId: string): Promise<FollowUp[]>;
  listByPet(petId: string): Promise<FollowUp[]>;
}
