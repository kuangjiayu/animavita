export type FollowUp = {
  id: string
  petId: string
  petName: string
  dueAt: string
  status: 'upcoming' | 'open' | 'done' | 'missed'
  note: string
  photos: string[]
  completedAt: string | null
}
