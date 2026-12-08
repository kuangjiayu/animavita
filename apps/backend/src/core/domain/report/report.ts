import { EntityError } from '../errors';

export type ReportTargetType = 'post' | 'comment';
export type ReportReason = 'spam' | 'abuse' | 'illegal' | 'other';
export type ReportStatus = 'pending' | 'handled';

const TARGET_TYPES: ReportTargetType[] = ['post', 'comment'];
const REASONS: ReportReason[] = ['spam', 'abuse', 'illegal', 'other'];
const MAX_DETAIL = 200;

type Attributes = {
  id?: string;
  reporterId: string;
  targetType: string;
  targetId: string;
  reason: string;
  detail?: string;
  status?: string;
  createdAt?: Date;
};

/** 用户提交的内容举报；处理动作属于管理端，v2 范围内只记录与标记 */
export default class Report {
  readonly id: string;
  readonly reporterId: string;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly reason: ReportReason;
  readonly detail: string;
  private _status: ReportStatus;
  readonly createdAt: Date;

  private constructor(attributes: Attributes) {
    if (!TARGET_TYPES.includes(attributes.targetType as ReportTargetType)) {
      throw new EntityError(
        `Invalid report target. Allowed values are ${TARGET_TYPES.join(',')}`,
      );
    }

    if (!REASONS.includes(attributes.reason as ReportReason)) {
      throw new EntityError(
        `Invalid report reason. Allowed values are ${REASONS.join(',')}`,
      );
    }

    if (!attributes.targetId) {
      throw new EntityError('Report target id is required');
    }

    const detail = (attributes.detail ?? '').trim();

    if (detail.length > MAX_DETAIL) {
      throw new EntityError(`Report detail cannot exceed ${MAX_DETAIL} characters`);
    }

    this.id = attributes.id ?? '';
    this.reporterId = attributes.reporterId;
    this.targetType = attributes.targetType as ReportTargetType;
    this.targetId = attributes.targetId;
    this.reason = attributes.reason as ReportReason;
    this.detail = detail;
    this._status = (attributes.status as ReportStatus) ?? 'pending';
    this.createdAt = attributes.createdAt ?? new Date();
  }

  get status(): ReportStatus {
    return this._status;
  }

  handle() {
    this._status = 'handled';
  }

  static create(attributes: Attributes): Report {
    return new Report(attributes);
  }
}
