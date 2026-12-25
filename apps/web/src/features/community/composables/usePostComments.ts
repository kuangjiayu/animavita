import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import type { QueryClient } from '@tanstack/vue-query'
import {
  createPostComment,
  deletePostComment,
  fetchPostComments,
} from '../api/post.api'
import { postKeys } from '../api/post.queries'

export function usePostCommentsQuery(id: MaybeRefOrGetter<string>) {
  return useQuery(() => {
    const postId = toValue(id)

    return {
      queryKey: postKeys.comments(postId),
      queryFn: () => fetchPostComments(postId),
      enabled: Boolean(postId),
    }
  })
}

function invalidatePostThread(
  queryClient: QueryClient,
  postId: string,
): Promise<void[]> {
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: postKeys.comments(postId),
    }),
    queryClient.invalidateQueries({
      queryKey: postKeys.interactions(postId),
    }),
    queryClient.invalidateQueries({ queryKey: postKeys.lists() }),
  ])
}

type CreateCommentVariables = {
  postId: string
  content: string
  parentId?: string
}

export function useCreatePostCommentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ postId, content, parentId }: CreateCommentVariables) =>
      createPostComment(postId, content, parentId),
    onSuccess: (_data, { postId }) =>
      invalidatePostThread(queryClient, postId),
  })
}

type DeleteCommentVariables = {
  postId: string
  commentId: string
}

export function useDeletePostCommentMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ postId, commentId }: DeleteCommentVariables) =>
      deletePostComment(postId, commentId),
    onSuccess: (_data, { postId }) =>
      invalidatePostThread(queryClient, postId),
  })
}
