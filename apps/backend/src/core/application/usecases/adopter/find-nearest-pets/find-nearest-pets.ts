import { Inject, Injectable } from '@nestjs/common';
import { UserService } from '../../../../../user/user.service';
import { UserRepository } from '../../../../../user/repositories/user-repository.interface';
import { PET_DAO, PetDao, PetFilters } from '../../../dao/pet.dao';
import {
  ADOPTION_REQUEST_DAO,
  AdoptionRequestDao,
} from '../../../dao/adoption-request.dao';
import PetSize from '../../../../domain/pet/size/size';
import PetMaturity from '../../../../domain/pet/maturity/maturity';
import PetGender from '../../../../domain/pet/gender/gender';
import PetType from '../../../../domain/pet/type/type';
import { EntityError } from '../../../../domain/errors';

type Input = {
  radius: number;
  adopterId: string;
  size?: string;
  maturity?: string;
  gender?: string;
  type?: string;
};

@Injectable()
export default class FindNearestPets {
  constructor(
    @Inject(PET_DAO) private readonly petDAO: PetDao,
    private readonly userService: UserService,
    private readonly userRepository: UserRepository,
    @Inject(ADOPTION_REQUEST_DAO)
    private readonly adoptionRequestDao: AdoptionRequestDao,
  ) {}

  async execute(input: Input) {
    const adopter = await this.userService.findById(input.adopterId);

    if (!adopter.location) {
      throw new EntityError('User location is required to find nearby pets');
    }

    const requestedPetIds = await this.adoptionRequestDao.getRequestedPetIds(
      input.adopterId,
    );

    const pets = await this.petDAO.findNearest({
      radius: input.radius,
      adopterId: adopter.id,
      coordinates: adopter.location,
      excludePetIds: requestedPetIds,
      filters: this.buildFilters(input),
    });

    return pets;
  }

  /**
   * 非法枚举交给领域值对象校验，抛 EntityError（422）。
   * 这样前端传 size=huge 会得到明确报错，而不是被静默忽略。
   */
  private buildFilters(input: Input): PetFilters {
    const filters: PetFilters = {};

    if (input.size) filters.size = new PetSize(input.size).getValue();
    if (input.maturity)
      filters.maturity = new PetMaturity(input.maturity).getValue();
    if (input.gender) filters.gender = new PetGender(input.gender).getValue();
    if (input.type) filters.type = new PetType(input.type).getValue();

    return filters;
  }
}
