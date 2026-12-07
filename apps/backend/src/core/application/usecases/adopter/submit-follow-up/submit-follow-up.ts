import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import FollowUpRepository, {
  FOLLOW_UP_REPOSITORY,
} from '../../../repositories/follow-up.repository';

/** 提交回访：只有领养人能提交，且一条只能提交一次 */
@Injectable()
export default class SubmitFollowUp {
  constructor(
    @Inject(FOLLOW_UP_REPOSITORY)
    private readonly followUpRepository: FollowUpRepository,
  ) {}

  async execute(
    { id, note, photos }: { id: string; note?: string; photos?: string[] },
    userId: string,
  ) {
    const followUp = await this.followUpRepository.getById(id);

    if (!followUp) {
      throw new NotFoundError('Follow-up not found');
    }

    if (followUp.adopterId !== userId) {
      throw new UnauthorizedError(
        "You're not authorized to submit this follow-up",
      );
    }

    // 状态与内容校验都在实体里（已提交 → 409；空内容 → 422）
    followUp.complete({ note, photos });
    await this.followUpRepository.store(followUp);

    return { id: followUp.id, status: followUp.status };
  }
}
