import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import {
  deletePost,
  fetchPostDetail,
  fetchPostInteractions,
  setPostInteraction,
} from '../api/post.api'
import { postKeys } from '../api/post.queries'
import type {
  InteractionKind,
  PostInteractions,
} from '../types/post.types'

export function createEmptyInteractions(): PostInteractions {
  return {
    liked: false,
    favorited: false,
    likeCount: 0,
    favoriteCount: 0,
    commentCount: 0,
  }
}

export function usePostDetailQuery(id: MaybeRefOrGetter<string>) {
  return useQuery(() => {
    const postId = toValue(id)

    return {
      queryKey: postKeys.detail(postId),
      queryFn: () => fetchPostDetail(postId),
      enabled: Boolean(postId),
    }
  })
}

export function usePostInteractionsQuery(id: MaybeRefOrGetter<string>) {
  return useQuery(() => {
    const postId = toValue(id)

    return {
      queryKey: postKeys.interactions(postId),
      queryFn: () => fetchPostInteractions(postId),
      // 详情页允许先按默认值展示，互动数据回来后再替换
      initialData: createEmptyInteractions,
      initialDataUpdatedAt: 0,
      staleTime: 0,
      retry: false,
      enabled: Boolean(postId),
    }
  })
}

type ToggleVariables = {
  postId: string
  kind: InteractionKind
  active: boolean
}

type ToggleContext = {
  previous: PostInteractions
}

export function useTogglePostInteractionMutation() {
  const queryClient = useQueryClient()

  return useMutation<PostInteractions, Error, ToggleVariables, ToggleContext>(
    {
      mutationFn: ({ postId, kind, active }) =>
        setPostInteraction(postId, kind, active),
      onMutate: async ({ postId, kind, active }) => {
        const key = postKeys.interactions(postId)
        await queryClient.cancelQueries({ queryKey: key })

        const previous =
          queryClient.getQueryData<PostInteractions>(key) ??
          createEmptyInteractions()
        const next = { ...previous }

        if (kind === 'like') {
          next.liked = active
          next.likeCount = Math.max(
            0,
            previous.likeCount + (active ? 1 : -1),
          )
        } else {
          next.favorited = active
          next.favoriteCount = Math.max(
            0,
            previous.favoriteCount + (active ? 1 : -1),
          )
        }

        queryClient.setQueryData(key, next)
        return { previous }
      },
      onSuccess: (data, { postId }) => {
        queryClient.setQueryData(postKeys.interactions(postId), data)
      },
      onError: async (_error, { postId }, context) => {
        const key = postKeys.interactions(postId)
        queryClient.setQueryData(
          key,
          context?.previous ?? createEmptyInteractions(),
        )
        // 请求失败时服务端状态可能已经变化，回滚后再拉一次做对账
        await queryClient.invalidateQueries({ queryKey: key })
      },
      onSettled: async () => {
        await queryClient.invalidateQueries({ queryKey: postKeys.lists() })
      },
    },
  )
}

export function useDeletePostMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (postId: string) => deletePost(postId),
    onSuccess: async (_data, postId) => {
      queryClient.removeQueries({ queryKey: postKeys.detail(postId) })
      queryClient.removeQueries({
        queryKey: postKeys.interactions(postId),
      })
      queryClient.removeQueries({ queryKey: postKeys.comments(postId) })
      await queryClient.invalidateQueries({ queryKey: postKeys.lists() })
    },
  })
}
