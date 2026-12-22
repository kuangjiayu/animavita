export type FollowUpStatus = 'upcoming' | 'open' | 'done' | 'missed'

export type FollowUp = {
  id: string
  petId: string
  petName: string
  dueAt: string
  status: FollowUpStatus
  note: string
  photos: string[]
  completedAt: string | null
}

export type SubmitFollowUpInput = {
  note: string
  photos: string[]
}
