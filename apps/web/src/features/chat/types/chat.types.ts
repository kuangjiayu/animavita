import type {
  ConversationDto,
  MessageDto,
  MessageFeed as SharedMessageFeed,
  OpenConversationRequest,
  OpenConversationResponse,
  SendMessageRequest,
} from '@animavita/types'

export type Conversation = ConversationDto
export type ChatMessage = MessageDto
export type MessageFeed = SharedMessageFeed
export type OpenConversationInput = OpenConversationRequest
export type OpenConversationResult = OpenConversationResponse
export type SendMessageInput = SendMessageRequest & {
  conversationId: string
}
