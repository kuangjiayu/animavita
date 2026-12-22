import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import {
  fetchMyFollowUps,
  fetchPetFollowUps,
  submitFollowUp,
} from '../api/follow-up.api'
import { followUpKeys } from '../api/follow-up.queries'
import type { SubmitFollowUpInput } from '../types/follow-up.types'

export function useMyFollowUpsQuery() {
  return useQuery({
    queryKey: followUpKeys.my(),
    queryFn: fetchMyFollowUps,
  })
}

export function usePetFollowUpsQuery(
  petId: MaybeRefOrGetter<string>,
  enabled: MaybeRefOrGetter<boolean>,
) {
  return useQuery(() => {
    const id = toValue(petId)

    return {
      queryKey: followUpKeys.forPet(id),
      queryFn: () => fetchPetFollowUps(id),
      enabled: Boolean(id) && toValue(enabled),
    }
  })
}

type SubmitVariables = {
  id: string
} & SubmitFollowUpInput

export function useSubmitFollowUpMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, note, photos }: SubmitVariables) =>
      submitFollowUp(id, { note, photos }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: followUpKeys.all }),
  })
}
