import { ConflictError, EntityError } from '../errors';

export type FollowUpStatus = 'pending' | 'done';

/** 回访窗口：第 N 天当天，限 24 小时内提交 */
export const SUBMIT_WINDOW_HOURS = 24;

export const MAX_FOLLOW_UP_PHOTOS = 9;
export const MAX_FOLLOW_UP_NOTE = 500;

/** 前端展示用的状态：未到期 / 可提交 / 已完成 / 已错过 */
export type FollowUpWindowState = 'upcoming' | 'open' | 'done' | 'missed';

type Attributes = {
  id?: string;
  requestId: string;
  petId: string;
  adopterId: string;
  ownerId: string;
  dueAt: Date;
  status?: string;
  note?: string;
  photos?: string[];
  completedAt?: Date | null;
};

/**
 * 领养后回访：领养成功时按 7/30/90 天生成三条待办。
 * 每条只在计划时间当天（24 小时内）可提交，
 * 提前不能交、过期不能再交，未交计为一次「错过」并影响领养信誉分。
 */
export default class FollowUp {
  readonly id: string;
  readonly requestId: string;
  readonly petId: string;
  readonly adopterId: string;
  readonly ownerId: string;
  readonly dueAt: Date;
  private _status: FollowUpStatus;
  private _note: string;
  private _photos: string[];
  private _completedAt: Date | null;

  private constructor(attributes: Attributes) {
    this.id = attributes.id ?? '';
    this.requestId = attributes.requestId;
    this.petId = attributes.petId;
    this.adopterId = attributes.adopterId;
    this.ownerId = attributes.ownerId;
    this.dueAt = attributes.dueAt;
    this._status = (attributes.status as FollowUpStatus) ?? 'pending';
    this._note = attributes.note ?? '';
    this._photos = attributes.photos ?? [];
    this._completedAt = attributes.completedAt ?? null;
  }

  get status(): FollowUpStatus {
    return this._status;
  }

  get note(): string {
    return this._note;
  }

  get photos(): string[] {
    return [...this._photos];
  }

  get completedAt(): Date | null {
    return this._completedAt;
  }

  /** 窗口开启时间：计划当天 00:00 */
  get opensAt(): Date {
    const start = new Date(this.dueAt);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  /** 窗口关闭时间：开启后 24 小时 */
  get closesAt(): Date {
    return new Date(this.opensAt.getTime() + SUBMIT_WINDOW_HOURS * 3600 * 1000);
  }

  windowState(now = new Date()): FollowUpWindowState {
    if (this._status === 'done') return 'done';
    if (now.getTime() < this.opensAt.getTime()) return 'upcoming';
    if (now.getTime() >= this.closesAt.getTime()) return 'missed';

    return 'open';
  }

  isMissed(now = new Date()): boolean {
    return this.windowState(now) === 'missed';
  }

  complete(
    { note, photos }: { note?: string; photos?: string[] },
    now = new Date(),
  ) {
    const state = this.windowState(now);

    if (state === 'done') {
      throw new ConflictError('This follow-up is already completed');
    }

    if (state === 'upcoming') {
      throw new EntityError(
        `This follow-up opens on ${this.opensAt.toISOString().slice(0, 10)}`,
      );
    }

    if (state === 'missed') {
      throw new ConflictError('The follow-up window has closed');
    }

    const trimmed = (note ?? '').trim();

    if (trimmed.length > MAX_FOLLOW_UP_NOTE) {
      throw new EntityError(
        `Follow-up note cannot exceed ${MAX_FOLLOW_UP_NOTE} characters`,
      );
    }

    const nextPhotos = photos ?? [];

    if (nextPhotos.length > MAX_FOLLOW_UP_PHOTOS) {
      throw new EntityError(
        `A follow-up can have at most ${MAX_FOLLOW_UP_PHOTOS} photos`,
      );
    }

    if (!trimmed && nextPhotos.length === 0) {
      throw new EntityError('Follow-up needs a note or at least one photo');
    }

    this._status = 'done';
    this._note = trimmed;
    this._photos = nextPhotos;
    this._completedAt = now;
  }

  static create(attributes: Attributes): FollowUp {
    return new FollowUp(attributes);
  }
}
