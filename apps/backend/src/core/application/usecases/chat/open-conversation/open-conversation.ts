import { Inject, Injectable } from '@nestjs/common';
import Conversation from '../../../../domain/chat/conversation';
import { EntityError, NotFoundError } from '../../../../domain/errors';
import PetRepository, {
  PET_REPOSITORY,
} from '../../../repositories/pet.repository';
import ConversationRepository, {
  CONVERSATION_REPOSITORY,
} from '../../../repositories/chat.repository';

/**
 * 「立即沟通」：拿到（或创建）我与这只宠物送养人的会话。
 * 幂等——重复点只会回到同一个会话，不会产生一堆空对话。
 */
@Injectable()
export default class OpenConversation {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
    @Inject(PET_REPOSITORY) private readonly petRepository: PetRepository,
  ) {}

  async execute(petId: string, userId: string) {
    const pet = await this.petRepository.getById(petId);

    if (!pet) {
      throw new NotFoundError('Pet not found');
    }

    if (pet.ownerId === userId) {
      throw new EntityError('You cannot start a conversation on your own pet');
    }

    const existing = await this.conversationRepository.findByPetAndAdopter(
      petId,
      userId,
    );

    if (existing) {
      return { id: existing.id };
    }

    const conversation = Conversation.create({
      petId,
      adopterId: userId,
      ownerId: pet.ownerId,
    });

    return this.conversationRepository.store(conversation);
  }
}
