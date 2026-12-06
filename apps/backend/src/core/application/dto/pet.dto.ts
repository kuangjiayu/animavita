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

/** 详情页多返回发布人名字，方便先知道在跟谁聊 */
export type PetDetailDto = PetDto & { ownerName: string };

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
