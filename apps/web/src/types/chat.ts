export type Conversation = {
  id: string
  petId: string
  petName: string
  adopterId: string
  ownerId: string
  counterpartId: string
  counterpartName: string
  lastMessage: string
  lastMessageAt: string
  unreadCount: number
}

export type ChatMessage = {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  content: string
  createdAt: string
}

export type MessageFeed = {
  items: ChatMessage[]
  nextCursor: string | null
}
