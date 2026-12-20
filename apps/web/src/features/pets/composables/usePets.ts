import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import {
  createPet,
  fetchFavoritePets,
  fetchPets,
} from '../api/pet.api'
import { petKeys } from '../api/pet.queries'
import type { CreatePetInput, PetFilters } from '../types/pet.types'

export function usePetsQuery(
  role: MaybeRefOrGetter<string>,
  filters: MaybeRefOrGetter<PetFilters>,
) {
  return useQuery(() => {
    const currentRole = toValue(role)
    const currentFilters = { ...toValue(filters) }

    return {
      queryKey: petKeys.list(currentRole, currentFilters),
      queryFn: () => fetchPets(currentRole, currentFilters),
      enabled: Boolean(currentRole),
    }
  })
}

export function useFavoritePetsQuery() {
  return useQuery({
    queryKey: petKeys.favorites(),
    queryFn: fetchFavoritePets,
  })
}

export function useCreatePetMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreatePetInput) => createPet(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: petKeys.lists() }),
  })
}
