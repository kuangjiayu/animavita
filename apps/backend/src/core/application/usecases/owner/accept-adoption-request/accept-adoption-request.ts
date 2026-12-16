import { Inject, Injectable } from '@nestjs/common';
import AdoptionRequestRepository, {
  ADOPTION_REQUEST_REPOSITORY,
} from '../../../repositories/adoption-request.repository';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import CreateFollowUps from '../../common/create-follow-ups/create-follow-ups';

export type AcceptAdoptionRequestInput = {
  requestId: string;
};

@Injectable()
export default class AcceptAdoptionRequest {
  constructor(
    @Inject(ADOPTION_REQUEST_REPOSITORY)
    private readonly adoptionRequestRepository: AdoptionRequestRepository,
    @Inject(PET_REPOSITORY)
    private readonly petRepository: PetRepository,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
    private readonly createFollowUps: CreateFollowUps,
  ) {}

  async execute(input: AcceptAdoptionRequestInput, ownerId: string) {
    // ① 当前登录者是谁。JWT 里只有 sub/email/sessionId，没有 role，所以必须查库
    const owner = await this.userRepository.getById(ownerId);

    if (!owner) {
      throw new NotFoundError('User not found');
    }

    // ② 只有 owner 角色能对申请做决定（adopter 只能取消自己的申请）
    if (!owner.role.isOwner) {
      throw new UnauthorizedError(
        'User is not authorized to accept adoption requests',
      );
    }

    // ③ 目标对象存在吗。注意：申请记录里只有 petId，没有主人信息
    const request = await this.adoptionRequestRepository.getById(
      input.requestId,
    );

    if (!request) {
      throw new NotFoundError('Adoption request not found');
    }

    // ④ 归属要看宠物：pet.ownerId 才是「这只宠物属于谁」
    const pet = await this.petRepository.getById(request.petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    // ⑤ 越权校验：不是这只宠物的主人就不能操作它的申请
    if (owner.id !== pet.ownerId) {
      throw new UnauthorizedError(
        "You're not authorized to accept requests for this pet",
      );
    }

    // ⑥ 状态变更交给实体：accept() 内部有守卫（只有 pending 能接受），
    //    重复同意会抛 ConflictError，use case 不需要自己判断状态
    request.accept();

    // ⑦ 唯一的写操作在最后：前面任何一步失败，数据库都不会被改动
    await this.adoptionRequestRepository.store(request);

    // ⑧ 级联：其余 pending 申请自动拒绝，宠物标记为已领养（CONTEXT.md: Cascade Denial）
    const others = await this.adoptionRequestRepository.getPendingByPetId(
      pet.id,
    );

    for (const other of others) {
      other.deny('pet_adopted');
      await this.adoptionRequestRepository.store(other);
    }

    pet.markAdopted();
    await this.petRepository.store(pet);

    // 领养成功后排 7 / 30 / 90 天回访，送养人据此确认宠物近况
    await this.createFollowUps.execute({
      requestId: request.id,
      petId: pet.id,
      adopterId: request.adopterId,
      ownerId: pet.ownerId,
    });
  }
}
