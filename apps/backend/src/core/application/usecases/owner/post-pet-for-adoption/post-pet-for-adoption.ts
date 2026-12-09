import { Inject, Injectable } from '@nestjs/common';
import { Pet } from '../../../../domain/pet/pet';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import {
  EntityError,
  NotFoundError,
  UnauthorizedError,
} from '../../../../domain/errors';

export type PostPetForAdoptionInput = {
  name: string;
  breed: string;
  maturity: string;
  type: string;
  gender: string;
  size: string;
  observations: string;
  photos: string[];
};

@Injectable()
export default class PostPetForAdoption {
  constructor(
    @Inject(PET_REPOSITORY) private readonly petRepository: PetRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
  ) {}

  async execute(input: PostPetForAdoptionInput, ownerId: string) {
    const user = await this.userRepository.getById(ownerId);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (!user.role) {
      throw new UnauthorizedError('User has no role assigned');
    }

    if (!user.role.canActAsOwner) {
      throw new UnauthorizedError(
        'User is not authorized to post a pet for adoption',
      );
    }

    const owner = user;

    // 发布宠物要用主人的位置（附近列表按距离筛），没有就明确告诉客户端去补，而不是崩成 500
    if (!owner.location) {
      throw new EntityError(
        'User location is required to post a pet for adoption',
      );
    }

    // 没有照片的领养信息几乎没人会点开，直接拒绝
    if (!input.photos || input.photos.length === 0) {
      throw new EntityError('At least one photo is required');
    }

    const petAttributes = {
      ...input,
      ownerId: owner.id,
      location: owner.location,
    };

    const pet = Pet.create(petAttributes);

    const { id } = await this.petRepository.store(pet);

    return { id };
  }
}
