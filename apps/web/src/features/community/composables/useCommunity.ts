import { toValue } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/vue-query'
import {
  createPost,
  fetchFavoritedPosts,
  fetchLikedPosts,
  fetchPostFeed,
} from '../api/post.api'
import { postKeys } from '../api/post.queries'
import type {
  CommunityTab,
  CreatePostInput,
  PostFeed,
} from '../types/post.types'

export function useCommunityFeedQuery(tab: MaybeRefOrGetter<CommunityTab>) {
  return useInfiniteQuery(() => {
    const currentTab = toValue(tab)

    return {
      queryKey: postKeys.feed(currentTab),
      queryFn: ({ pageParam }): Promise<PostFeed> => {
        if (currentTab === 'all') return fetchPostFeed(pageParam)
        if (currentTab === 'liked') {
          return fetchLikedPosts().then((items) => ({
            items,
            nextCursor: null,
          }))
        }
        return fetchFavoritedPosts().then((items) => ({
          items,
          nextCursor: null,
        }))
      },
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    }
  })
}

export function useCreatePostMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreatePostInput) => createPost(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: postKeys.lists() }),
  })
}
