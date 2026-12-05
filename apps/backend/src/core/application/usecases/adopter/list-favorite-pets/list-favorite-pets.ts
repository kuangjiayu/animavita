import { Inject, Injectable } from '@nestjs/common';
import PetFavoriteRepository, {
  PET_FAVORITE_REPOSITORY,
} from '../../../repositories/pet-favorite.repository';
import { PET_DAO, PetDao } from '../../../dao/pet.dao';
import { PetDto } from '../../../dto/pet.dto';
import { toPetDto } from '../../../dto/to-pet-dto';

/** 我的收藏：按收藏时间倒序，宠物本身可能已下架或已领养，一并返回状态 */
@Injectable()
export default class ListFavoritePets {
  constructor(
    @Inject(PET_FAVORITE_REPOSITORY)
    private readonly favoriteRepository: PetFavoriteRepository,
    @Inject(PET_DAO) private readonly petDao: PetDao,
  ) {}

  async execute(userId: string): Promise<PetDto[]> {
    const petIds = await this.favoriteRepository.listPetIds(userId);

    if (petIds.length === 0) return [];

    const pets = await this.petDao.getByIds(petIds);

    return pets.map((pet) => toPetDto(pet));
  }
}
