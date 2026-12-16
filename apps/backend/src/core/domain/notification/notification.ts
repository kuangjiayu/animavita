import { EntityError } from '../errors';

export type NotificationType =
  | 'post_liked'
  | 'post_favorited'
  | 'post_commented'
  | 'comment_replied';

const validTypes: NotificationType[] = [
  'post_liked',
  'post_favorited',
  'post_commented',
  'comment_replied',
];

type Attributes = {
  id?: string;
  recipientId: string;
  actorId: string;
  type: string;
  postId: string;
  commentId?: string;
  read?: boolean;
  createdAt?: Date;
};

/**
 * 一条站内通知。
 * 不通知自己：由创建方（NotificationService）保证，实体只校验类型。
 */
export default class Notification {
  readonly id: string;
  readonly recipientId: string;
  readonly actorId: string;
  readonly type: NotificationType;
  readonly postId: string;
  readonly commentId?: string;
  readonly read: boolean;
  readonly createdAt: Date;

  private constructor(attributes: Attributes) {
    this.id = attributes.id ?? '';
    this.recipientId = attributes.recipientId;
    this.actorId = attributes.actorId;
    this.postId = attributes.postId;
    this.commentId = attributes.commentId;
    this.read = attributes.read ?? false;
    this.createdAt = attributes.createdAt ?? new Date();
    this.type = Notification.validateType(attributes.type);
  }

  private static validateType(type: string): NotificationType {
    if (!validTypes.includes(type as NotificationType)) {
      throw new EntityError(
        `Invalid notification type: ${type}. Must be one of: ${validTypes.join(
          ', ',
        )}`,
      );
    }

    return type as NotificationType;
  }

  static create(attributes: Attributes): Notification {
    return new Notification(attributes);
  }
}
