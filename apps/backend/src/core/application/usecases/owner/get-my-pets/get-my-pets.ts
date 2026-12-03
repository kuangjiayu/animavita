import { Inject, Injectable } from '@nestjs/common';
import { PET_DAO, PetDao } from '../../../dao/pet.dao';
import { PetDto } from '../../../dto/pet.dto';
import { toPetDto } from '../../../dto/to-pet-dto';

type Output = PetDto[];

@Injectable()
export default class GetMyPets {
  constructor(@Inject(PET_DAO) private readonly petDAO: PetDao) {}

  async execute(ownerId: string): Promise<Output> {
    const pets = await this.petDAO.getByOwner(ownerId);

    // DAO 返回的是扁平对象，toPetDto 负责统一形状（含 ownerId/status）
    return pets.map((pet) => toPetDto(pet));
  }
}
