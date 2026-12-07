import { Inject, Injectable } from '@nestjs/common';
import Conversation from '../../../../domain/chat/conversation';
import { EntityError, NotFoundError } from '../../../../domain/errors';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import ConversationRepository, {
  CONVERSATION_REPOSITORY,
} from '../../../repositories/chat.repository';

type Input = {
  petId: string;
  /** 送养人从审批视图发起时，需要指定和哪位申请人聊 */
  adopterId?: string;
};

/**
 * 「立即沟通」：拿到（或创建）一只宠物下某个领养人的会话。
 * - 领养人发起：对话对象是自己
 * - 送养人发起：必须指定 adopterId（审批视图里点「立即沟通」）
 * 幂等——重复点只会回到同一个会话。
 */
@Injectable()
export default class OpenConversation {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
    @Inject(PET_REPOSITORY) private readonly petRepository: PetRepository,
  ) {}

  async execute({ petId, adopterId }: Input, userId: string) {
    const pet = await this.petRepository.getById(petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    const isOwner = pet.ownerId === userId;

    if (isOwner && !adopterId) {
      throw new EntityError(
        'adopterId is required when the owner starts the conversation',
      );
    }

    // 主人发起时对话对象由入参决定，否则就是自己（领养人发起）
    const targetAdopterId = isOwner ? adopterId : userId;

    if (targetAdopterId === pet.ownerId) {
      throw new EntityError('You cannot start a conversation with yourself');
    }

    const existing = await this.conversationRepository.findByPetAndAdopter(
      petId,
      targetAdopterId,
    );

    if (existing) {
      return { id: existing.id };
    }

    const conversation = Conversation.create({
      petId,
      adopterId: targetAdopterId,
      ownerId: pet.ownerId,
    });

    return this.conversationRepository.store(conversation);
  }
}
