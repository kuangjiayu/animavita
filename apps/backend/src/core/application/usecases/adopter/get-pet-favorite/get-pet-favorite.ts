import { Inject, Injectable } from '@nestjs/common';
import PetFavoriteRepository, {
  PET_FAVORITE_REPOSITORY,
} from '../../../repositories/pet-favorite.repository';

/** 详情页需要知道「我收藏过这只宠物没有」 */
@Injectable()
export default class GetPetFavorite {
  constructor(
    @Inject(PET_FAVORITE_REPOSITORY)
    private readonly favoriteRepository: PetFavoriteRepository,
  ) {}

  async execute(petId: string, userId: string) {
    return { favorited: await this.favoriteRepository.exists(userId, petId) };
  }
}
