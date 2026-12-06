import { ConversationDto } from '../dto/chat.dto';

export const CONVERSATION_DAO = 'CONVERSATION_DAO';

export interface ConversationDao {
  listByUser(userId: string): Promise<ConversationDto[]>;
}
