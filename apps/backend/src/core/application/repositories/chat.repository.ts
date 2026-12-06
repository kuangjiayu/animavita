import Conversation from '../../domain/chat/conversation';
import Message from '../../domain/chat/message';

export const CONVERSATION_REPOSITORY = 'CONVERSATION_REPOSITORY';
export const MESSAGE_REPOSITORY = 'MESSAGE_REPOSITORY';

export default interface ConversationRepository {
  getById(id: string): Promise<Conversation | null>;
  /** 同一宠物同一领养人只会有一条 */
  findByPetAndAdopter(
    petId: string,
    adopterId: string,
  ): Promise<Conversation | null>;
  store(conversation: Conversation): Promise<{ id: string }>;
  /** 收到新消息时更新会话的排序时间 */
  touch(conversationId: string): Promise<void>;
  countUnread(conversationId: string, userId: string): Promise<number>;
  markRead(conversationId: string, userId: string): Promise<void>;
}

export interface MessageRepository {
  listByConversation(
    conversationId: string,
    options: { cursor?: string; limit?: number },
  ): Promise<Message[]>;
  store(message: Message): Promise<{ id: string }>;
}
