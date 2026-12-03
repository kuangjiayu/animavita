import { NearPet, PetLike } from '../dto/pet.dto';

export const PET_DAO = 'PET_DAO';

interface FindNearestInput {
  radius: number;
  adopterId: string;
  coordinates: {
    longitude: number;
    latitude: number;
  };
  excludePetIds?: string[];
}

export interface PetDao {
  findNearest(input: FindNearestInput): Promise<NearPet[]>;
  getByOwner(ownerId: string): Promise<PetLike[]>;
}
