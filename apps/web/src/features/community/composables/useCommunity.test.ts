import type { App } from 'vue'
import { computed, defineComponent, h, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { postKeys } from '../api/post.queries'
import { useCommunityFeedQuery, useCreatePostMutation } from './useCommunity'
import type { CommunityTab, Post } from '../types/post.types'

const api = vi.hoisted(() => ({
  fetchPostFeed: vi.fn(),
  fetchLikedPosts: vi.fn(),
  fetchFavoritedPosts: vi.fn(),
  createPost: vi.fn(),
}))

vi.mock('../api/post.api', () => api)

function postFixture(content: string): Post {
  return {
    id: content,
    authorId: 'author-1',
    authorName: 'Alice',
    content,
    images: [],
    likeCount: 0,
    favoriteCount: 0,
    commentCount: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
  }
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

describe('useCommunityFeedQuery', () => {
  beforeEach(() => {
    api.fetchPostFeed.mockReset()
    api.fetchLikedPosts.mockReset()
    api.fetchFavoritedPosts.mockReset()
    api.createPost.mockReset()
  })

  it('信息流支持游标加载更多，切换标签时改查点赞列表', async () => {
    api.fetchPostFeed
      .mockResolvedValueOnce({
        items: [postFixture('one')],
        nextCursor: 'next-1',
      })
      .mockResolvedValueOnce({
        items: [postFixture('two')],
        nextCursor: null,
      })
    api.fetchLikedPosts.mockResolvedValueOnce([postFixture('liked')])

    const tab = ref<CommunityTab>('all')
    const queryClient = createQueryClient()
    const wrapper = mount(
      defineComponent({
        setup() {
          const { data, fetchNextPage, hasNextPage } =
            useCommunityFeedQuery(tab)
          const items = computed(
            () =>
              data.value?.pages
                .flatMap((page) => page.items.map((item) => item.content))
                .join(',') ?? '',
          )

          return () =>
            h('div', [
              h('span', { 'data-testid': 'items' }, items.value),
              hasNextPage.value
                ? h(
                    'button',
                    {
                      onClick: () => {
                        void fetchNextPage().catch(() => undefined)
                      },
                    },
                    'more',
                  )
                : null,
            ])
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="items"]').text()).toBe('one'),
    )
    await vi.waitFor(() =>
      expect(wrapper.find('button').exists()).toBe(true),
    )
    expect(api.fetchPostFeed).toHaveBeenNthCalledWith(1, undefined)

    await wrapper.find('button').trigger('click')
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="items"]').text()).toBe('one,two'),
    )
    expect(api.fetchPostFeed).toHaveBeenNthCalledWith(2, 'next-1')

    tab.value = 'liked'
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="items"]').text()).toBe('liked'),
    )
    expect(api.fetchLikedPosts).toHaveBeenCalledTimes(1)
    await vi.waitFor(() =>
      expect(wrapper.find('button').exists()).toBe(false),
    )

    wrapper.unmount()
    queryClient.clear()
  })

  it('发帖成功后失效所有社区列表缓存', async () => {
    const queryClient = createQueryClient()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    api.createPost.mockResolvedValueOnce({ id: 'post-1' })

    const wrapper = mount(
      defineComponent({
        setup() {
          const { mutateAsync } = useCreatePostMutation()

          return () =>
            h(
              'button',
              {
                onClick: () => {
                  void mutateAsync({
                    content: 'hello',
                    images: [],
                  }).catch(() => undefined)
                },
              },
              'create',
            )
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.createPost).toHaveBeenCalledWith({
        content: 'hello',
        images: [],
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
})
