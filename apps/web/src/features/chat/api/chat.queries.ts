export const chatKeys = {
  all: ['chat'] as const,
  conversations: () => [...chatKeys.all, 'conversations'] as const,
  messages: () => [...chatKeys.all, 'messages'] as const,
  messageList: (conversationId: string) =>
    [...chatKeys.messages(), conversationId] as const,
}
