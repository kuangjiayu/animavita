import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { deletePost } from '../../community/api/post.api'
import { postKeys } from '../../community/api/post.queries'
import { removePet } from '../../pets/api/pet.api'
import { petKeys } from '../../pets/api/pet.queries'
import { adoptionRequestKeys } from '../../adoption/api/adoption.queries'
import { reportKeys } from '../../reports/api/report.queries'
import { fetchAdminPets, fetchAdminPosts } from '../api/admin.api'
import { adminKeys } from '../api/admin.queries'

function normalizeQuery(query: MaybeRefOrGetter<string>) {
  return (toValue(query) ?? '').trim()
}

export function useAdminPetsQuery(
  query: MaybeRefOrGetter<string>,
  enabled: MaybeRefOrGetter<boolean>,
) {
  return useQuery(() => {
    const keyword = normalizeQuery(query)

    return {
      queryKey: adminKeys.pets(keyword),
      queryFn: () => fetchAdminPets(keyword),
      enabled: toValue(enabled),
      refetchOnWindowFocus: true,
    }
  })
}

export function useAdminPostsQuery(
  query: MaybeRefOrGetter<string>,
  enabled: MaybeRefOrGetter<boolean>,
) {
  return useQuery(() => {
    const keyword = normalizeQuery(query)

    return {
      queryKey: adminKeys.posts(keyword),
      queryFn: () => fetchAdminPosts(keyword),
      enabled: toValue(enabled),
      refetchOnWindowFocus: true,
    }
  })
}

export function useRemoveAdminPetMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (petId: string) => removePet(petId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.petsRoot() }),
        queryClient.invalidateQueries({ queryKey: petKeys.all }),
        queryClient.invalidateQueries({
          queryKey: adoptionRequestKeys.all,
        }),
      ]),
  })
}

export function useDeleteAdminPostMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (postId: string) => deletePost(postId),
    onSuccess: async (_data, postId) => {
      queryClient.removeQueries({ queryKey: postKeys.detail(postId) })
      queryClient.removeQueries({
        queryKey: postKeys.interactions(postId),
      })
      queryClient.removeQueries({ queryKey: postKeys.comments(postId) })

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminKeys.postsRoot() }),
        queryClient.invalidateQueries({ queryKey: postKeys.all }),
        queryClient.invalidateQueries({ queryKey: reportKeys.all }),
      ])
    },
  })
}
