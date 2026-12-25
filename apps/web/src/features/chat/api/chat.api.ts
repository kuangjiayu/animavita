import { request } from '../../../api'
import type {
  Conversation,
  MessageFeed,
  OpenConversationInput,
  OpenConversationResult,
  SendMessageInput,
} from '../types/chat.types'

export function fetchConversations(): Promise<Conversation[]> {
  return request<Conversation[]>('/chat/conversations')
}

export function fetchMessages(conversationId: string): Promise<MessageFeed> {
  return request<MessageFeed>(
    `/chat/conversations/${encodeURIComponent(conversationId)}/messages`,
  )
}

export function openConversation(
  input: OpenConversationInput,
): Promise<OpenConversationResult> {
  return request<OpenConversationResult>('/chat/conversations', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function sendMessage(
  input: SendMessageInput,
): Promise<{ id: string }> {
  return request<{ id: string }>(
    `/chat/conversations/${encodeURIComponent(input.conversationId)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ content: input.content }),
    },
  )
}
