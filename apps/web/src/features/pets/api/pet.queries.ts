import type { PetFilters } from '../types/pet.types'

export const petKeys = {
  all: ['pets'] as const,
  lists: () => [...petKeys.all, 'list'] as const,
  list: (role: string, filters: PetFilters) =>
    [...petKeys.lists(), role, { ...filters }] as const,
  details: () => [...petKeys.all, 'detail'] as const,
  detail: (id: string) => [...petKeys.details(), id] as const,
  favorites: () => [...petKeys.all, 'favorites'] as const,
  favorite: (id: string) => [...petKeys.all, 'favorite', id] as const,
}
