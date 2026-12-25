import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { petKeys } from '../../pets/api/pet.queries'
import {
  fetchAdoptionRequestDetail,
  fetchMyAdoptionRequests,
  transitionAdoptionRequest,
} from '../api/adoption.api'
import { adoptionRequestKeys } from '../api/adoption.queries'
import type {
  AdoptionAction,
  AdoptionRequest,
  AdoptionRequestDetail,
  AdoptionRequestStatus,
} from '../types/adoption.types'

export function useMyAdoptionRequestsQuery() {
  return useQuery({
    queryKey: adoptionRequestKeys.list(),
    queryFn: fetchMyAdoptionRequests,
  })
}

export function useAdoptionRequestDetailQuery(
  id: MaybeRefOrGetter<string>,
  enabled: MaybeRefOrGetter<boolean>,
) {
  return useQuery(() => {
    const requestId = toValue(id)

    return {
      queryKey: adoptionRequestKeys.detail(requestId),
      queryFn: () => fetchAdoptionRequestDetail(requestId),
      enabled: Boolean(requestId) && toValue(enabled),
    }
  })
}

type TransitionVariables = {
  id: string
  action: AdoptionAction
}

type TransitionContext = {
  previousList?: AdoptionRequest[]
  previousDetail?: AdoptionRequestDetail
}

const nextStatusByAction: Record<AdoptionAction, AdoptionRequestStatus> = {
  accept: 'accepted',
  deny: 'denied',
  cancel: 'cancelled',
}

export function useAdoptionRequestTransitionMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, TransitionVariables, TransitionContext>({
    mutationFn: ({ id, action }) => transitionAdoptionRequest(id, action),
    onMutate: async ({ id, action }) => {
      const nextStatus = nextStatusByAction[action]

      await Promise.all([
        queryClient.cancelQueries({ queryKey: adoptionRequestKeys.list() }),
        queryClient.cancelQueries({
          queryKey: adoptionRequestKeys.detail(id),
        }),
      ])

      const previousList = queryClient.getQueryData<AdoptionRequest[]>(
        adoptionRequestKeys.list(),
      )
      const previousDetail =
        queryClient.getQueryData<AdoptionRequestDetail>(
          adoptionRequestKeys.detail(id),
        )

      if (previousList) {
        queryClient.setQueryData(
          adoptionRequestKeys.list(),
          previousList.map((item) =>
            item.id === id ? { ...item, status: nextStatus } : item,
          ),
        )
      }

      if (previousDetail) {
        queryClient.setQueryData(adoptionRequestKeys.detail(id), {
          ...previousDetail,
          status: nextStatus,
        })
      }

      return { previousList, previousDetail }
    },
    onError: (_error, { id }, context) => {
      if (context?.previousList) {
        queryClient.setQueryData(
          adoptionRequestKeys.list(),
          context.previousList,
        )
      }
      if (context?.previousDetail) {
        queryClient.setQueryData(
          adoptionRequestKeys.detail(id),
          context.previousDetail,
        )
      }
    },
    onSettled: async (_data, error, { action }) => {
      const invalidations = [
        queryClient.invalidateQueries({
          queryKey: adoptionRequestKeys.list(),
        }),
        queryClient.invalidateQueries({
          queryKey: adoptionRequestKeys.details(),
        }),
      ]

      // 同意会让宠物变成 adopted，其他待处理申请也会被级联拒绝
      if (!error && action === 'accept') {
        invalidations.push(
          queryClient.invalidateQueries({ queryKey: petKeys.all }),
        )
      }

      await Promise.all(invalidations)
    },
  })
}
