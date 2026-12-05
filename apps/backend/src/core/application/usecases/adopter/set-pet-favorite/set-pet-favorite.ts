import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../../domain/errors';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import PetFavoriteRepository, {
  PET_FAVORITE_REPOSITORY,
} from '../../../repositories/pet-favorite.repository';

type Input = { petId: string; favorited: boolean };

/** 收藏宠物：幂等，重复收藏不会报错，也不会重复记录 */
@Injectable()
export default class SetPetFavorite {
  constructor(
    @Inject(PET_REPOSITORY)
    private readonly petRepository: PetRepository,
    @Inject(PET_FAVORITE_REPOSITORY)
    private readonly favoriteRepository: PetFavoriteRepository,
  ) {}

  async execute({ petId, favorited }: Input, userId: string) {
    const pet = await this.petRepository.getById(petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    if (favorited) {
      await this.favoriteRepository.add(userId, petId);
    } else {
      await this.favoriteRepository.remove(userId, petId);
    }

    return { favorited };
  }
}
