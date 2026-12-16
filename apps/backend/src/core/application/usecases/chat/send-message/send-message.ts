import { Inject, Injectable } from '@nestjs/common';
import Message from '../../../../domain/chat/message';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import ConversationRepository, {
  CONVERSATION_REPOSITORY,
  MessageRepository,
  MESSAGE_REPOSITORY,
} from '../../../repositories/chat.repository';

@Injectable()
export default class SendMessage {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepository: MessageRepository,
  ) {}

  async execute(
    { conversationId, content }: { conversationId: string; content: string },
    userId: string,
  ) {
    const conversation = await this.conversationRepository.getById(
      conversationId,
    );

    if (!conversation) {
      throw new NotFoundError('Conversation not found');
    }

    // 不是会话参与者就不能发言（防止猜到 id 后插话）
    if (!conversation.hasParticipant(userId)) {
      throw new UnauthorizedError(
        'You are not a participant of this conversation',
      );
    }

    const message = Message.create({
      conversationId,
      senderId: userId,
      content,
    });
    const { id } = await this.messageRepository.store(message);

    // 更新会话排序时间，会话列表按它倒序
    await this.conversationRepository.touch(conversationId);

    return { id };
  }
}
