import { Inject, Injectable } from '@nestjs/common';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import { NotFoundError } from '../../../../domain/errors';

type Output = {
  id: string;
  ownerId: string;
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
export default class GetPet {
  constructor(
    @Inject(PET_REPOSITORY)
    private readonly petRepository: PetRepository,
  ) {}

  async execute(petId: string): Promise<Output> {
    const pet = await this.petRepository.getById(petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    return {
      id: pet.id,
      ownerId: pet.ownerId,
      name: pet.name,
      breed: pet.breed,
      maturity: pet.maturity,
      type: pet.type,
      gender: pet.gender,
      size: pet.size,
      observations: pet.observations,
      photos: pet.photos,
    };
  }
}
