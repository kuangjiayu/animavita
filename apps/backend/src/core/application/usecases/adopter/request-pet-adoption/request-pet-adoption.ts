import { Inject, Injectable } from '@nestjs/common';
import { AdoptionRequest } from '../../../../domain/adoption-request/adoption-request';
import AdoptionRequestRepository, {
  ADOPTION_REQUEST_REPOSITORY,
} from '../../../repositories/adoption-request.repository';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import {
  NotFoundError,
  UnauthorizedError,
  ConflictError,
} from '../../../../domain/errors';

export type RequestPetAdoptionInput = {
  petId: string;
  questionnaire?: {
    housing?: string;
    hasExperience?: boolean;
    dailyHours?: number;
    familyAgreed?: boolean;
    note?: string;
  };
};

@Injectable()
export default class RequestPetAdoption {
  constructor(
    @Inject(ADOPTION_REQUEST_REPOSITORY)
    private readonly adoptionRequestRepository: AdoptionRequestRepository,
    @Inject(PET_REPOSITORY)
    private readonly petRepository: PetRepository,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(input: RequestPetAdoptionInput, adopterId: string) {
    const user = await this.userRepository.getById(adopterId);

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (!user.role) {
      throw new UnauthorizedError('User has no role assigned');
    }

    if (!user.role.canActAsAdopter) {
      throw new UnauthorizedError(
        'User is not authorized to request pet adoption',
      );
    }

    const pet = await this.petRepository.getById(input.petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    // 一人一宠只能有一条申请（CONTEXT.md: one request per pet, ever）——
    // 取消也是终态，不能重申；唯一索引保证这一点
    const existingRequest =
      await this.adoptionRequestRepository.getByPetAndAdopter(
        input.petId,
        adopterId,
      );

    if (existingRequest) {
      throw new ConflictError('You have already requested this pet');
    }

    const adoptionRequest = AdoptionRequest.create({
      petId: input.petId,
      adopterId,
      // 问卷由前端必填；后端允许为空以兼容早期数据与老客户端
      questionnaire: input.questionnaire ?? null,
    });

    const { id } = await this.adoptionRequestRepository.store(adoptionRequest);

    return { id };
  }
}
