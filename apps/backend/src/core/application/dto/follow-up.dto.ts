export type FollowUpDto = {
  id: string;
  petId: string;
  petName: string;
  dueAt: string;
  status: 'upcoming' | 'open' | 'done' | 'missed';
  note: string;
  photos: string[];
  completedAt: string | null;
};

export const FOLLOW_UP_OFFSETS_IN_DAYS = [7, 30, 90] as const;
