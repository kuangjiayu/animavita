import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ConversationSchema,
  MessageSchema,
  MongoConversation,
  MongoMessage,
} from '../infra/mongo/schemas/chat.schema';
import { MongoPet, PetSchema } from '../infra/mongo/schemas/pet.schema';
import MongoConversationRepository from '../infra/repositories/mongo-conversation.repository';
import MongoMessageRepository from '../infra/repositories/mongo-message.repository';
import MongoConversationDao from '../infra/dao/mongo-conversation.dao';
import { ChatController } from '../infra/controllers/chat.controller';
import {
  CONVERSATION_REPOSITORY,
  MESSAGE_REPOSITORY,
} from '../core/application/repositories/chat.repository';
import { CONVERSATION_DAO } from '../core/application/dao/conversation.dao';
import { PET_REPOSITORY } from '../core/application/repositories/pet.repository';
import { MongoPetRepository } from '../infra/repositories/mongo-pet.repository';
import OpenConversation from '../core/application/usecases/chat/open-conversation/open-conversation';
import ListConversations from '../core/application/usecases/chat/list-conversations/list-conversations';
import ListMessages from '../core/application/usecases/chat/list-messages/list-messages';
import SendMessage from '../core/application/usecases/chat/send-message/send-message';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MongoConversation.name, schema: ConversationSchema },
      { name: MongoMessage.name, schema: MessageSchema },
      { name: MongoPet.name, schema: PetSchema },
    ]),
  ],
  controllers: [ChatController],
  providers: [
    OpenConversation,
    ListConversations,
    ListMessages,
    SendMessage,
    {
      provide: CONVERSATION_REPOSITORY,
      useClass: MongoConversationRepository,
    },
    { provide: MESSAGE_REPOSITORY, useClass: MongoMessageRepository },
    { provide: CONVERSATION_DAO, useClass: MongoConversationDao },
    // OpenConversation 需要按 id 查宠物
    { provide: PET_REPOSITORY, useClass: MongoPetRepository },
  ],
})
export class ChatModule {}
