export type PetDto = {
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
  status: 'available' | 'adopted' | 'removed';
};

export type NearPet = PetDto & {
  location: {
    longitude: number;
    latitude: number;
  };
  user: {
    id: string;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
};

/** 实体 / DAO 都能提供的最小形状 */
export type PetLike = Omit<PetDto, 'ownerId'> & { ownerId?: string };
