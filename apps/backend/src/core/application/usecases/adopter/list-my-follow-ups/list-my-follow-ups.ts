import { Inject, Injectable } from '@nestjs/common';
import FollowUpRepository, {
  FOLLOW_UP_REPOSITORY,
} from '../../../repositories/follow-up.repository';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import { FollowUpDto } from '../../../dto/follow-up.dto';

/** 我的回访：领养人视角，待办按时间正序，逾期的单独标记 */
@Injectable()
export default class ListMyFollowUps {
  constructor(
    @Inject(FOLLOW_UP_REPOSITORY)
    private readonly followUpRepository: FollowUpRepository,
    @Inject(PET_REPOSITORY) private readonly petRepository: PetRepository,
  ) {}

  async execute(adopterId: string): Promise<FollowUpDto[]> {
    const followUps = await this.followUpRepository.listByAdopter(adopterId);
    const names = new Map<string, string>();

    const items: FollowUpDto[] = [];

    for (const followUp of followUps) {
      if (!names.has(followUp.petId)) {
        const pet = await this.petRepository.getById(followUp.petId);
        names.set(followUp.petId, pet?.name ?? '');
      }

      items.push({
        id: followUp.id,
        petId: followUp.petId,
        petName: names.get(followUp.petId) ?? '',
        dueAt: followUp.dueAt.toISOString(),
        status: followUp.windowState(),
        note: followUp.note,
        photos: followUp.photos,
        completedAt: followUp.completedAt
          ? followUp.completedAt.toISOString()
          : null,
      });
    }

    return items;
  }
}
