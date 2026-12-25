import { Inject, Injectable } from '@nestjs/common';
import {
  CONVERSATION_DAO,
  ConversationDao,
} from '../../../dao/conversation.dao';
import { ConversationDto } from '../../../dto/chat.dto';

@Injectable()
export default class ListConversations {
  constructor(
    @Inject(CONVERSATION_DAO) private readonly conversationDao: ConversationDao,
  ) {}

  async execute(userId: string): Promise<ConversationDto[]> {
    return this.conversationDao.listByUser(userId);
  }
}
