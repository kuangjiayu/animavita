import { EntityError } from '../errors';

type Attributes = {
  id?: string;
  petId: string;
  adopterId: string;
  ownerId: string;
  lastMessageAt?: Date;
  createdAt?: Date;
};

/**
 * 一个「宠物 → 送养人」的对话。
 * 同一只宠物、同一个领养人只会有一个会话（唯一索引兜底），
 * 否则用户反复点「立即沟通」会生成一堆空会话。
 */
export default class Conversation {
  readonly id: string;
  readonly petId: string;
  readonly adopterId: string;
  readonly ownerId: string;
  readonly lastMessageAt: Date;
  readonly createdAt: Date;

  private constructor(attributes: Attributes) {
    if (attributes.adopterId === attributes.ownerId) {
      throw new EntityError(
        'Owner cannot start a conversation with themselves',
      );
    }

    this.id = attributes.id ?? '';
    this.petId = attributes.petId;
    this.adopterId = attributes.adopterId;
    this.ownerId = attributes.ownerId;
    this.lastMessageAt = attributes.lastMessageAt ?? new Date();
    this.createdAt = attributes.createdAt ?? new Date();
  }

  /** 参与者才能读写这个会话 */
  hasParticipant(userId: string): boolean {
    return userId === this.adopterId || userId === this.ownerId;
  }

  counterpartOf(userId: string): string {
    return userId === this.adopterId ? this.ownerId : this.adopterId;
  }

  static create(attributes: Attributes): Conversation {
    return new Conversation(attributes);
  }
}
