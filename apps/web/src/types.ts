export type Pet = {
  id: string
  name: string
  breed: string
  type: string
  size: string
  maturity: string
  photos: string[]
  status: 'available' | 'adopted' | 'removed'
}

export type PetDetail = Pet & {
  ownerId: string
  ownerName: string
  gender: string
  observations: string
}

export type RequestStatus = 'pending' | 'accepted' | 'denied' | 'cancelled'

export type AdoptionRequest = {
  id: string
  petId: string
  status: RequestStatus
  createdAt: string
  pet: { id: string; name: string; breed: string; type: string; owner: { id: string; name: string } }
  adopter: { id: string; name: string }
}
