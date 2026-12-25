import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import AdoptionRequestRepository, {
  ADOPTION_REQUEST_REPOSITORY,
} from '../../../repositories/adoption-request.repository';

type Input = {
  id: string;
};

@Injectable()
export default class RemovePostedPet {
  constructor(
    @Inject(PET_REPOSITORY) private readonly petRepository: PetRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(ADOPTION_REQUEST_REPOSITORY)
    private readonly adoptionRequestRepository: AdoptionRequestRepository,
  ) {}

  async execute({ id: petId }: Input, ownerId: string) {
    const owner = await this.userRepository.getById(ownerId);
    const pet = await this.petRepository.getById(petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    // 送养人可以下架自己的宠物；管理员可以下架任何违规宠物
    const isOwner = pet.ownerId === ownerId;
    const isAdmin = Boolean(owner?.role?.isAdmin);

    if (!isOwner && !isAdmin) {
      throw new UnauthorizedError("You're not authorized to remove this pet");
    }

    // 软删除：标记 removed，已有申请仍可解析（ADR-0003）；已领养的不允许撤下（ADR-0007）
    pet.markRemoved();
    await this.petRepository.store(pet);

    // CONTEXT.md：撤下发布时，这只宠物下所有 pending 申请以 pet_removed 结束
    const pending = await this.adoptionRequestRepository.getPendingByPetId(
      pet.id,
    );

    for (const request of pending) {
      request.deny('pet_removed');
      await this.adoptionRequestRepository.store(request);
    }
  }
}
