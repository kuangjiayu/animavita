import { Inject, Injectable } from '@nestjs/common';
import FollowUp from '../../../../domain/follow-up/follow-up';
import FollowUpRepository, {
  FOLLOW_UP_REPOSITORY,
} from '../../../repositories/follow-up.repository';
import { FOLLOW_UP_OFFSETS_IN_DAYS } from '../../../dto/follow-up.dto';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 领养成功时按 7 / 30 / 90 天生成三条回访任务。
 * 不做定时任务：列表查询时按 dueAt 计算是否逾期即可，
 * 少一个调度组件要维护，也不会因为进程重启漏跑。
 */
@Injectable()
export default class CreateFollowUps {
  constructor(
    @Inject(FOLLOW_UP_REPOSITORY)
    private readonly followUpRepository: FollowUpRepository,
  ) {}

  async execute(input: {
    requestId: string;
    petId: string;
    adopterId: string;
    ownerId: string;
    acceptedAt?: Date;
  }): Promise<void> {
    const acceptedAt = input.acceptedAt ?? new Date();

    const followUps = FOLLOW_UP_OFFSETS_IN_DAYS.map((days) =>
      FollowUp.create({
        requestId: input.requestId,
        petId: input.petId,
        adopterId: input.adopterId,
        ownerId: input.ownerId,
        dueAt: new Date(acceptedAt.getTime() + days * DAY_MS),
      }),
    );

    await this.followUpRepository.storeMany(followUps);
  }
}
