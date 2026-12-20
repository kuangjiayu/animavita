import type { AdoptionQuestionnaire } from '../../pets/types/pet.types'

export type AdoptionRequestStatus =
  | 'pending'
  | 'accepted'
  | 'denied'
  | 'cancelled'

export type AdoptionAction = 'accept' | 'deny' | 'cancel'

export type AdoptionDenialReason =
  | 'rejected_by_owner'
  | 'pet_adopted'
  | 'pet_removed'

export type AdoptionRequest = {
  id: string
  petId: string
  adopterId: string
  status: AdoptionRequestStatus
  denialReason: AdoptionDenialReason | null
  createdAt: string
  updatedAt: string
  pet: {
    id: string
    name: string
    breed: string
    type: string
    owner: { id: string; name: string }
  }
  adopter: { id: string; name: string }
}

export type AdoptionReputation = {
  score: number
  missedCount: number
  completedCount: number
  pendingCount: number
}

export type AdoptionRequestDetail = {
  id: string
  status: AdoptionRequestStatus
  denialReason: AdoptionDenialReason | null
  pet: {
    id: string
    name: string
    breed: string
    photo: string
  }
  adopter: {
    id: string
    name: string
    reputation: AdoptionReputation
  }
  questionnaire: AdoptionQuestionnaire | null
}
