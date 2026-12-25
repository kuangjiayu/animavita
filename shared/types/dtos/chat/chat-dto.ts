export type ConversationDto = {
  id: string;
  petId: string;
  petName: string;
  adopterId: string;
  ownerId: string;
  counterpartId: string;
  counterpartName: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
};

export type MessageDto = {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  content: string;
  createdAt: string;
};

export type MessageFeed = {
  items: MessageDto[];
  nextCursor: string | null;
};

export type OpenConversationRequest = {
  petId: string;
  adopterId?: string;
};

export type OpenConversationResponse = {
  id: string;
};

export type SendMessageRequest = {
  content: string;
};

export type SendMessageResponse = {
  id: string;
};
