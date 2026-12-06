import { Inject, Injectable } from '@nestjs/common';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import { NotFoundError } from '../../../../domain/errors';
import { PetDetailDto } from '../../../dto/pet.dto';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import { toPetDto } from '../../../dto/to-pet-dto';


@Injectable()
export default class GetPet {
  constructor(
    @Inject(PET_REPOSITORY)
    private readonly petRepository: PetRepository,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(petId: string): Promise<PetDetailDto> {
    const pet = await this.petRepository.getById(petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    const owner = await this.userRepository.getById(pet.ownerId);

    // 详情页要显示发布人，方便「立即沟通」前先知道在和谁聊
    return { ...toPetDto(pet), ownerName: owner?.name ?? '' };
  }
}
