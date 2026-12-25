import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtPayload } from '../../auth/strategies/accessToken.strategy';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import { MemberGuard } from '../../guards/member.guard';
import OpenConversation from '../../core/application/usecases/chat/open-conversation/open-conversation';
import ListConversations from '../../core/application/usecases/chat/list-conversations/list-conversations';
import ListMessages from '../../core/application/usecases/chat/list-messages/list-messages';
import SendMessage from '../../core/application/usecases/chat/send-message/send-message';
import type {
  OpenConversationRequest,
  SendMessageRequest,
} from '@animavita/types';

@Controller('api/v1/chat')
@UseGuards(AccessTokenGuard)
export class ChatController {
  constructor(
    private readonly openConversation: OpenConversation,
    private readonly listConversations: ListConversations,
    private readonly listMessages: ListMessages,
    private readonly sendMessage: SendMessage,
  ) {}

  /** 宠物详情页「立即沟通」：拿到或创建会话 */
  @Post('conversations')
  @UseGuards(MemberGuard)
  async open(
    @Body() body: OpenConversationRequest,
    @User() { sub }: JwtPayload,
  ) {
    // owner 通过审批视图发起时要指定申请人，adopter 自己发起时不需要
    return this.openConversation.execute(
      { petId: body.petId, adopterId: body.adopterId },
      sub,
    );
  }

  @Get('conversations')
  async list(@User() { sub }: JwtPayload) {
    return this.listConversations.execute(sub);
  }

  @Get('conversations/:id/messages')
  async messages(
    @Param('id') id: string,
    @User() { sub }: JwtPayload,
    @Query('cursor') cursor?: string,
  ) {
    return this.listMessages.execute(id, sub, { cursor });
  }

  @Post('conversations/:id/messages')
  @UseGuards(MemberGuard)
  async send(
    @Param('id') id: string,
    @Body() body: SendMessageRequest,
    @User() { sub }: JwtPayload,
  ) {
    return this.sendMessage.execute(
      { conversationId: id, content: body.content },
      sub,
    );
  }
}
