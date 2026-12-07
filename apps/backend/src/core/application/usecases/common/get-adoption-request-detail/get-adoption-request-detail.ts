import { Inject, Injectable } from '@nestjs/common';
import {
  NotFoundError,
  UnauthorizedError,
} from '../../../../domain/errors';
import AdoptionRequestRepository, {
  ADOPTION_REQUEST_REPOSITORY,
} from '../../../repositories/adoption-request.repository';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import FollowUpRepository, {
  FOLLOW_UP_REPOSITORY,
} from '../../../repositories/follow-up.repository';
import {
  calculateReputation,
  Reputation,
} from '../../../../domain/follow-up/reputation';

export type AdoptionRequestDetail = {
  id: string;
  status: string;
  denialReason: string | null;
  pet: {
    id: string;
    name: string;
    breed: string;
    photo: string;
  };
  adopter: {
    id: string;
    name: string;
    reputation: Reputation;
  };
  questionnaire: {
    housing: string;
    hasExperience: boolean;
    dailyHours: number;
    familyAgreed: boolean;
    note: string;
  } | null;
};

/** 审批视图：送养人在决定前看申请人情况（含问卷），申请人也能看自己填的 */
@Injectable()
export default class GetAdoptionRequestDetail {
  constructor(
    @Inject(ADOPTION_REQUEST_REPOSITORY)
    private readonly adoptionRequestRepository: AdoptionRequestRepository,
    @Inject(PET_REPOSITORY) private readonly petRepository: PetRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
    @Inject(FOLLOW_UP_REPOSITORY)
    private readonly followUpRepository: FollowUpRepository,
  ) {}

  async execute(
    requestId: string,
    userId: string,
  ): Promise<AdoptionRequestDetail> {
    const request = await this.adoptionRequestRepository.getById(requestId);

    if (!request) {
      throw new NotFoundError('Adoption request not found');
    }

    const pet = await this.petRepository.getById(request.petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    // 只有这只宠物的主人和申请人本人能看
    if (userId !== pet.ownerId && userId !== request.adopterId) {
      throw new UnauthorizedError(
        "You're not authorized to view this adoption request",
      );
    }

    const [adopter, followUps] = await Promise.all([
      this.userRepository.getById(request.adopterId),
      this.followUpRepository.listByAdopter(request.adopterId),
    ]);

    return {
      id: request.id,
      status: request.status,
      denialReason: request.denialReason,
      pet: {
        id: pet.id,
        name: pet.name,
        breed: pet.breed,
        photo: pet.photos[0] ?? '',
      },
      adopter: {
        id: request.adopterId,
        name: adopter?.name ?? '',
        // 送养人据此判断申请人是否靠谱（错过回访会扣分）
        reputation: calculateReputation(followUps),
      },
      questionnaire: request.questionnaire
        ? request.questionnaire.toJSON()
        : null,
    };
  }
}
