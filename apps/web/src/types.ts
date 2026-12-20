export type RequestStatus = 'pending' | 'accepted' | 'denied' | 'cancelled'

export type AdoptionRequest = {
  id: string
  petId: string
  status: RequestStatus
  createdAt: string
  pet: { id: string; name: string; breed: string; type: string; owner: { id: string; name: string } }
  adopter: { id: string; name: string }
}
