import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import {
  applyForPet,
  fetchPetDetail,
  fetchPetFavorite,
  setPetFavorite,
} from '../api/pet.api'
import { petKeys } from '../api/pet.queries'
import type {
  AdoptionQuestionnaire,
  FavoriteState,
} from '../types/pet.types'

export function usePetDetailQuery(id: MaybeRefOrGetter<string>) {
  return useQuery(() => {
    const petId = toValue(id)

    return {
      queryKey: petKeys.detail(petId),
      queryFn: () => fetchPetDetail(petId),
      enabled: Boolean(petId),
    }
  })
}

export function usePetFavoriteQuery(
  id: MaybeRefOrGetter<string>,
  enabled: MaybeRefOrGetter<boolean>,
) {
  return useQuery(() => {
    const petId = toValue(id)

    return {
      queryKey: petKeys.favorite(petId),
      queryFn: () => fetchPetFavorite(petId),
      enabled: Boolean(petId) && toValue(enabled),
      retry: false,
    }
  })
}

type FavoriteVariables = {
  petId: string
  favorited: boolean
}

type FavoriteContext = {
  previous?: FavoriteState
}

export function useFavoriteMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, FavoriteVariables, FavoriteContext>({
    mutationFn: ({ petId, favorited }) => setPetFavorite(petId, favorited),
    onMutate: async ({ petId, favorited }) => {
      await queryClient.cancelQueries({
        queryKey: petKeys.favorite(petId),
      })
      const previous = queryClient.getQueryData<FavoriteState>(
        petKeys.favorite(petId),
      )
      queryClient.setQueryData(petKeys.favorite(petId), { favorited })
      return { previous }
    },
    onError: (_error, { petId, favorited }, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          petKeys.favorite(petId),
          context.previous,
        )
      } else {
        queryClient.setQueryData(petKeys.favorite(petId), {
          favorited: !favorited,
        })
      }
    },
    onSettled: async (_data, _error, { petId }) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: petKeys.favorite(petId),
        }),
        queryClient.invalidateQueries({
          queryKey: petKeys.favorites(),
        }),
      ])
    },
  })
}

type ApplyVariables = {
  petId: string
  questionnaire: AdoptionQuestionnaire
}

export function useApplyAdoptionMutation() {
  return useMutation({
    mutationFn: ({ petId, questionnaire }: ApplyVariables) =>
      applyForPet(petId, questionnaire),
  })
}
