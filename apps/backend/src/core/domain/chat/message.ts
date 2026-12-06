import { EntityError } from '../errors';

export const MAX_MESSAGE_LENGTH = 1000;

type Attributes = {
  id?: string;
  conversationId: string;
  senderId: string;
  content: string;
  readAt?: Date;
  createdAt?: Date;
};

/** 会话里的一条消息；已读用 readAt 表示，null 即未读 */
export default class Message {
  readonly id: string;
  readonly conversationId: string;
  readonly senderId: string;
  readonly content: string;
  readonly readAt?: Date;
  readonly createdAt: Date;

  private constructor(attributes: Attributes) {
    const content = (attributes.content ?? '').trim();

    if (!content) {
      throw new EntityError('Message cannot be empty');
    }

    if (content.length > MAX_MESSAGE_LENGTH) {
      throw new EntityError(
        `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters`,
      );
    }

    this.id = attributes.id ?? '';
    this.conversationId = attributes.conversationId;
    this.senderId = attributes.senderId;
    this.content = content;
    this.readAt = attributes.readAt;
    this.createdAt = attributes.createdAt ?? new Date();
  }

  static create(attributes: Attributes): Message {
    return new Message(attributes);
  }
}
