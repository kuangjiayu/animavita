import type { App } from 'vue'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { postKeys } from '../api/post.queries'
import {
  useDeletePostMutation,
  usePostInteractionsQuery,
  useTogglePostInteractionMutation,
} from './usePostDetail'
import type { PostInteractions } from '../types/post.types'

const api = vi.hoisted(() => ({
  deletePost: vi.fn(),
  fetchPostDetail: vi.fn(),
  fetchPostInteractions: vi.fn(),
  setPostInteraction: vi.fn(),
}))

vi.mock('../api/post.api', () => api)

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function queryPlugin(queryClient: QueryClient) {
  return {
    install(app: App) {
      app.use(VueQueryPlugin, { queryClient })
    },
  }
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
    },
  })
}

function mountToggle(
  queryClient: QueryClient,
  variables: {
    postId: string
    kind: 'like' | 'favorite'
    active: boolean
  },
) {
  return mount(
    defineComponent({
      setup() {
        const { mutateAsync } = useTogglePostInteractionMutation()

        return () =>
          h(
            'button',
            {
              onClick: () => {
                void mutateAsync(variables).catch(() => undefined)
              },
            },
            'toggle',
          )
      },
    }),
    { global: { plugins: [queryPlugin(queryClient)] } },
  )
}

const previousInteractions: PostInteractions = {
  liked: false,
  favorited: false,
  likeCount: 2,
  favoriteCount: 1,
  commentCount: 0,
}

describe('usePostInteractionsQuery', () => {
  beforeEach(() => {
    api.fetchPostInteractions.mockReset()
  })

  it('先用默认值渲染，随后拉取真实互动数据', async () => {
    const queryClient = createQueryClient()
    api.fetchPostInteractions.mockResolvedValueOnce({
      liked: true,
      favorited: false,
      likeCount: 5,
      favoriteCount: 1,
      commentCount: 2,
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          const { data } = usePostInteractionsQuery('post-1')

          return () =>
            h('span', String(data.value?.likeCount ?? 'loading'))
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await vi.waitFor(() =>
      expect(api.fetchPostInteractions).toHaveBeenCalledWith('post-1'),
    )
    await vi.waitFor(() => expect(wrapper.text()).toBe('5'))

    wrapper.unmount()
    queryClient.clear()
  })
})

describe('useTogglePostInteractionMutation', () => {
  beforeEach(() => {
    api.setPostInteraction.mockReset()
  })

  it('点赞先乐观更新，成功后写回服务端结果并失效列表', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(
      postKeys.interactions('post-1'),
      previousInteractions,
    )
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const pending = deferred<PostInteractions>()
    api.setPostInteraction.mockReturnValueOnce(pending.promise)

    const wrapper = mountToggle(queryClient, {
      postId: 'post-1',
      kind: 'like',
      active: true,
    })
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.setPostInteraction).toHaveBeenCalledWith(
        'post-1',
        'like',
        true,
      ),
    )
    await vi.waitFor(() =>
      expect(
        queryClient.getQueryData<PostInteractions>(
          postKeys.interactions('post-1'),
        ),
      ).toEqual({
        ...previousInteractions,
        liked: true,
        likeCount: 3,
      }),
    )

    pending.resolve({
      liked: true,
      favorited: false,
      likeCount: 99,
      favoriteCount: 1,
      commentCount: 4,
    })
    await vi.waitFor(() =>
      expect(
        queryClient.getQueryData<PostInteractions>(
          postKeys.interactions('post-1'),
        ),
      ).toEqual({
        liked: true,
        favorited: false,
        likeCount: 99,
        favoriteCount: 1,
        commentCount: 4,
      }),
    )
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: postKeys.lists(),
      }),
    )

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })

  it('取消收藏失败时回滚到之前的互动状态', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(
      postKeys.interactions('post-1'),
      previousInteractions,
    )
    const pending = deferred<PostInteractions>()
    api.setPostInteraction.mockReturnValueOnce(pending.promise)

    const wrapper = mountToggle(queryClient, {
      postId: 'post-1',
      kind: 'favorite',
      active: true,
    })
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(
        queryClient.getQueryData<PostInteractions>(
          postKeys.interactions('post-1'),
        ),
      ).toEqual({
        ...previousInteractions,
        favorited: true,
        favoriteCount: 2,
      }),
    )

    pending.reject(new Error('network down'))
    await vi.waitFor(() =>
      expect(
        queryClient.getQueryData<PostInteractions>(
          postKeys.interactions('post-1'),
        ),
      ).toEqual(previousInteractions),
    )

    wrapper.unmount()
    queryClient.clear()
  })
})

describe('useDeletePostMutation', () => {
  beforeEach(() => {
    api.deletePost.mockReset()
  })

  it('删帖成功后移除详情相关缓存并失效列表', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(postKeys.detail('post-1'), { id: 'post-1' })
    queryClient.setQueryData(
      postKeys.interactions('post-1'),
      previousInteractions,
    )
    queryClient.setQueryData(postKeys.comments('post-1'), [])
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    api.deletePost.mockResolvedValueOnce(undefined)

    const wrapper = mount(
      defineComponent({
        setup() {
          const { mutateAsync } = useDeletePostMutation()

          return () =>
            h(
              'button',
              {
                onClick: () => {
                  void mutateAsync('post-1').catch(() => undefined)
                },
              },
              'delete',
            )
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.deletePost).toHaveBeenCalledWith('post-1'),
    )
    await vi.waitFor(() => {
      expect(queryClient.getQueryData(postKeys.detail('post-1'))).toBe(
        undefined,
      )
      expect(
        queryClient.getQueryData(postKeys.interactions('post-1')),
      ).toBe(undefined)
      expect(queryClient.getQueryData(postKeys.comments('post-1'))).toBe(
        undefined,
      )
    })
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: postKeys.lists(),
      }),
    )

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })
})
