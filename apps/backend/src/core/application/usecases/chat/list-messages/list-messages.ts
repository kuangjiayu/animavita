import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import ConversationRepository, {
  CONVERSATION_REPOSITORY,
  MessageRepository,
  MESSAGE_REPOSITORY,
} from '../../../repositories/chat.repository';
import { MessageFeed } from '../../../dto/chat.dto';

/** 读消息时顺手把对方发来的消息标记为已读（打开会话即已读） */
@Injectable()
export default class ListMessages {
  constructor(
    @Inject(CONVERSATION_REPOSITORY)
    private readonly conversationRepository: ConversationRepository,
    @Inject(MESSAGE_REPOSITORY)
    private readonly messageRepository: MessageRepository,
  ) {}

  async execute(
    conversationId: string,
    userId: string,
    options: { cursor?: string; limit?: number } = {},
  ): Promise<MessageFeed> {
    const conversation = await this.conversationRepository.getById(
      conversationId,
    );

    if (!conversation) {
      throw new NotFoundError('Conversation not found');
    }

    // 只有会话的两个参与者能看内容
    if (!conversation.hasParticipant(userId)) {
      throw new UnauthorizedError(
        'You are not a participant of this conversation',
      );
    }

    const messages = await this.messageRepository.listByConversation(
      conversationId,
      options,
    );

    await this.conversationRepository.markRead(conversationId, userId);

    return {
      items: messages.map((message) => ({
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        senderName: '',
        content: message.content,
        createdAt: message.createdAt.toISOString(),
      })),
      nextCursor:
        messages.length > 0 ? messages[0].createdAt.toISOString() : null,
    };
  }
}
