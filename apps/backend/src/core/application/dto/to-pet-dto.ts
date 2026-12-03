import { PetDto, PetLike } from './pet.dto';

/**
 * 唯一的「实体/DAO → DTO」映射。
 * 加字段只改这里，三条读路径（详情 / 我的宠物 / 附近）自动跟着变。
 */
export function toPetDto(pet: PetLike): PetDto {
  return {
    id: pet.id,
    ownerId: pet.ownerId ?? '',
    name: pet.name,
    breed: pet.breed,
    maturity: pet.maturity,
    type: pet.type,
    gender: pet.gender,
    size: pet.size,
    observations: pet.observations,
    photos: pet.photos,
    status: pet.status,
  };
}
