import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import FollowUpRepository, {
  FOLLOW_UP_REPOSITORY,
} from '../../../repositories/follow-up.repository';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import { FollowUpDto } from '../../../dto/follow-up.dto';

/** 某只宠物的回访记录（送养人看「成长记录」，确认宠物过得好不好） */
@Injectable()
export default class ListPetFollowUps {
  constructor(
    @Inject(FOLLOW_UP_REPOSITORY)
    private readonly followUpRepository: FollowUpRepository,
    @Inject(PET_REPOSITORY) private readonly petRepository: PetRepository,
  ) {}

  async execute(petId: string, userId: string): Promise<FollowUpDto[]> {
    const pet = await this.petRepository.getById(petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    // 回访内容属于领养人与送养人之间，外人不可见
    if (pet.ownerId !== userId) {
      throw new UnauthorizedError(
        "You're not authorized to view follow-ups of this pet",
      );
    }

    const followUps = await this.followUpRepository.listByPet(petId);

    return followUps.map((followUp) => ({
      id: followUp.id,
      petId: followUp.petId,
      petName: pet.name,
      dueAt: followUp.dueAt.toISOString(),
      status: followUp.windowState(),
      note: followUp.note,
      photos: followUp.photos,
      completedAt: followUp.completedAt
        ? followUp.completedAt.toISOString()
        : null,
    }));
  }
}
