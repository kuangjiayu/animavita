import { request } from '../../../api'
import type {
  AdoptionQuestionnaire,
  CreatePetInput,
  FavoriteState,
  Pet,
  PetDetail,
  PetFilters,
} from '../types/pet.types'

function buildNearbyQuery(filters: PetFilters) {
  const params = new URLSearchParams({ radius: '500' })

  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value)
  }

  return `/pets/nearMe?${params.toString()}`
}

export function fetchPets(role: string, filters: PetFilters): Promise<Pet[]> {
  if (role === 'admin') return request<Pet[]>('/admin/pets?limit=100')
  if (role === 'adopter') return request<Pet[]>(buildNearbyQuery(filters))
  return request<Pet[]>('/pets/my')
}

export function fetchPetDetail(petId: string): Promise<PetDetail> {
  return request<PetDetail>(`/pets/${encodeURIComponent(petId)}`)
}

export function fetchFavoritePets(): Promise<Pet[]> {
  return request<Pet[]>('/pets/favorites')
}

export function fetchPetFavorite(petId: string): Promise<FavoriteState> {
  return request<FavoriteState>(
    `/pets/${encodeURIComponent(petId)}/favorite`,
  )
}

export function setPetFavorite(
  petId: string,
  favorited: boolean,
): Promise<void> {
  return request<void>(`/pets/${encodeURIComponent(petId)}/favorite`, {
    method: favorited ? 'PUT' : 'DELETE',
  })
}

export function applyForPet(
  petId: string,
  questionnaire: AdoptionQuestionnaire,
): Promise<void> {
  return request<void>(`/pets/${encodeURIComponent(petId)}/request`, {
    method: 'POST',
    body: JSON.stringify({ questionnaire }),
  })
}

export function createPet(input: CreatePetInput): Promise<void> {
  return request<void>('/pets', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

/** Withdraw a pet posting. The backend also cascade-denies pending requests. */
export function removePet(petId: string): Promise<void> {
  return request<void>(`/pets/${encodeURIComponent(petId)}`, {
    method: 'DELETE',
  })
}
