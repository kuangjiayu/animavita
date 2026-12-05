import { NearPet, PetLike } from '../dto/pet.dto';

export const PET_DAO = 'PET_DAO';

export type PetFilters = {
  size?: string;
  maturity?: string;
  gender?: string;
  type?: string;
};

interface FindNearestInput {
  radius: number;
  adopterId: string;
  coordinates: {
    longitude: number;
    latitude: number;
  };
  excludePetIds?: string[];
  filters?: PetFilters;
}

export interface PetDao {
  findNearest(input: FindNearestInput): Promise<NearPet[]>;
  getByOwner(ownerId: string): Promise<PetLike[]>;
  /** 按 id 批量取（收藏页用），返回顺序与入参一致 */
  getByIds(petIds: string[]): Promise<PetLike[]>;
}
