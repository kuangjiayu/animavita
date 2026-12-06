export type ConversationDto = {
  id: string;
  petId: string;
  petName: string;
  adopterId: string;
  ownerId: string;
  /** 对方的名字（当前用户视角） */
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
