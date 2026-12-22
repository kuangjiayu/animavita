import type { App } from 'vue'
import { computed, defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { notificationKeys } from '../api/notification.queries'
import {
  useMarkAllNotificationsReadMutation,
  useNotificationsFeedQuery,
  useUnreadNotificationCountQuery,
} from './useNotifications'
import type { NotificationItem } from '../types/notification.types'

const api = vi.hoisted(() => ({
  fetchNotifications: vi.fn(),
  fetchUnreadNotificationCount: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}))

vi.mock('../api/notification.api', () => api)

function notificationFixture(
  id: string,
  read: boolean,
  actorName = 'Alice',
): NotificationItem {
  return {
    id,
    type: 'post_liked',
    postId: 'post-1',
    commentId: null,
    actorId: 'actor-1',
    actorName,
    postExcerpt: '可爱的小狗',
    read,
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

describe('useNotifications', () => {
  beforeEach(() => {
    api.fetchNotifications.mockReset()
    api.fetchUnreadNotificationCount.mockReset()
    api.markAllNotificationsRead.mockReset()
  })

  it('通知列表支持游标加载更多', async () => {
    api.fetchNotifications
      .mockResolvedValueOnce({
        items: [notificationFixture('n1', false, 'Alice')],
        nextCursor: 'next-1',
        unreadCount: 1,
      })
      .mockResolvedValueOnce({
        items: [notificationFixture('n2', true, 'Bob')],
        nextCursor: null,
        unreadCount: 1,
      })

    const queryClient = createQueryClient()
    const wrapper = mount(
      defineComponent({
        setup() {
          const { data, fetchNextPage, hasNextPage } =
            useNotificationsFeedQuery()
          const names = computed(
            () =>
              data.value?.pages
                .flatMap((page) =>
                  page.items.map((item) => item.actorName),
                )
                .join(',') ?? '',
          )

          return () =>
            h('div', [
              h('span', { 'data-testid': 'items' }, names.value),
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
      expect(wrapper.find('[data-testid="items"]').text()).toBe('Alice'),
    )
    expect(api.fetchNotifications).toHaveBeenNthCalledWith(1, undefined)

    await vi.waitFor(() =>
      expect(wrapper.find('button').exists()).toBe(true),
    )
    await wrapper.find('button').trigger('click')
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="items"]').text()).toBe('Alice,Bob'),
    )
    expect(api.fetchNotifications).toHaveBeenNthCalledWith(2, 'next-1')
    await vi.waitFor(() =>
      expect(wrapper.find('button').exists()).toBe(false),
    )

    wrapper.unmount()
    queryClient.clear()
  })

  it('未读数查询返回服务端计数', async () => {
    api.fetchUnreadNotificationCount.mockResolvedValueOnce({
      unreadCount: 3,
    })
    const queryClient = createQueryClient()

    const wrapper = mount(
      defineComponent({
        setup() {
          const { data } = useUnreadNotificationCountQuery()

          return () =>
            h('span', String(data.value?.unreadCount ?? 'loading'))
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await vi.waitFor(() =>
      expect(api.fetchUnreadNotificationCount).toHaveBeenCalledTimes(1),
    )
    await vi.waitFor(() => expect(wrapper.text()).toBe('3'))

    wrapper.unmount()
    queryClient.clear()
  })

  it('全部已读后更新未读数、列表已读状态并失效列表', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(notificationKeys.feed(), {
      pages: [
        {
          items: [
            notificationFixture('n1', false, 'Alice'),
            notificationFixture('n2', true, 'Bob'),
          ],
          nextCursor: null,
          unreadCount: 1,
        },
      ],
      pageParams: [undefined],
    })
    queryClient.setQueryData(notificationKeys.unreadCount(), {
      unreadCount: 1,
    })
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    api.markAllNotificationsRead.mockResolvedValueOnce({ unreadCount: 0 })

    const wrapper = mount(
      defineComponent({
        setup() {
          const { mutateAsync } = useMarkAllNotificationsReadMutation()

          return () =>
            h(
              'button',
              {
                onClick: () => {
                  void mutateAsync().catch(() => undefined)
                },
              },
              'read-all',
            )
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.markAllNotificationsRead).toHaveBeenCalledTimes(1),
    )
    await vi.waitFor(() => {
      const feed = queryClient.getQueryData<{
        pages: Array<{
          items: NotificationItem[]
          unreadCount: number
        }>
      }>(notificationKeys.feed())
      expect(feed?.pages[0].items.every((item) => item.read)).toBe(true)
      expect(feed?.pages[0].unreadCount).toBe(0)
      expect(
        queryClient.getQueryData(notificationKeys.unreadCount()),
      ).toEqual({ unreadCount: 0 })
    })
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: notificationKeys.feed(),
      }),
    )

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })
})
