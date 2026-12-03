import { Inject, Injectable } from '@nestjs/common';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import { NotFoundError } from '../../../../domain/errors';
import { PetDto } from '../../../dto/pet.dto';
import { toPetDto } from '../../../dto/to-pet-dto';


@Injectable()
export default class GetPet {
  constructor(
    @Inject(PET_REPOSITORY)
    private readonly petRepository: PetRepository,
  ) {}

  async execute(petId: string): Promise<PetDto> {
    const pet = await this.petRepository.getById(petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    return toPetDto(pet);
  }
}
