import type { App } from 'vue'
import { defineComponent, h, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chatKeys } from '../api/chat.queries'
import {
  useConversationUnreadCount,
  useMessagesQuery,
  useOpenConversationMutation,
  useSendMessageMutation,
} from './useChat'
import type { Conversation, MessageFeed } from '../types/chat.types'

const api = vi.hoisted(() => ({
  fetchConversations: vi.fn(),
  fetchMessages: vi.fn(),
  openConversation: vi.fn(),
  sendMessage: vi.fn(),
}))

vi.mock('../api/chat.api', () => api)

function conversationFixture(
  id: string,
  unreadCount: number,
): Conversation {
  return {
    id,
    petId: 'pet-' + id,
    petName: 'Luna',
    adopterId: 'adopter-1',
    ownerId: 'owner-1',
    counterpartId: 'counterpart-1',
    counterpartName: '小明',
    lastMessage: '你好',
    lastMessageAt: '2026-01-01T00:00:00.000Z',
    unreadCount,
  }
}

function feedFixture(conversationId: string, content: string): MessageFeed {
  return {
    items: [
      {
        id: 'message-' + conversationId,
        conversationId,
        senderId: 'counterpart-1',
        senderName: '小明',
        content,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    nextCursor: null,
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
      mutations: { retry: false },
    },
  })
}

describe('useChat', () => {
  beforeEach(() => {
    api.fetchConversations.mockReset()
    api.fetchMessages.mockReset()
    api.openConversation.mockReset()
    api.sendMessage.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('会话列表共享缓存并派生未读总数', async () => {
    const queryClient = createQueryClient()
    api.fetchConversations.mockResolvedValueOnce([
      conversationFixture('c1', 2),
      conversationFixture('c2', 3),
    ])

    const wrapper = mount(
      defineComponent({
        setup() {
          const { data, unreadCount } = useConversationUnreadCount()

          return () =>
            h('span', String(data.value?.length ?? 0) + ':' + unreadCount.value)
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await vi.waitFor(() => expect(wrapper.text()).toBe('2:5'))
    expect(api.fetchConversations).toHaveBeenCalledTimes(1)

    wrapper.unmount()
    queryClient.clear()
  })

  it('读取消息后同步清掉共享会话列表中的未读数', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(chatKeys.conversations(), [
      conversationFixture('c1', 4),
      conversationFixture('c2', 2),
    ])
    api.fetchMessages.mockResolvedValueOnce(feedFixture('c1', '第一句'))

    const wrapper = mount(
      defineComponent({
        setup() {
          const { data } = useMessagesQuery('c1')
          return () => h('span', data.value?.items[0]?.content ?? 'loading')
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await vi.waitFor(() => expect(wrapper.text()).toBe('第一句'))
    const conversations = queryClient.getQueryData<Conversation[]>(
      chatKeys.conversations(),
    )
    expect(conversations?.map((item) => item.unreadCount)).toEqual([0, 2])

    wrapper.unmount()
    queryClient.clear()
  })

  it('切换会话 id 后按新 key 缓存，不会复用上一个会话的消息', async () => {
    const queryClient = createQueryClient()
    const id = ref('c1')
    api.fetchMessages.mockImplementation(async (conversationId: string) =>
      feedFixture(conversationId, '消息-' + conversationId),
    )

    const wrapper = mount(
      defineComponent({
        setup() {
          const { data } = useMessagesQuery(id)
          return () => h('span', data.value?.items[0]?.content ?? 'loading')
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await vi.waitFor(() => expect(wrapper.text()).toBe('消息-c1'))
    id.value = 'c2'
    await vi.waitFor(() => expect(wrapper.text()).toBe('消息-c2'))

    expect(api.fetchMessages).toHaveBeenNthCalledWith(1, 'c1')
    expect(api.fetchMessages).toHaveBeenNthCalledWith(2, 'c2')
    expect(
      queryClient.getQueryData<MessageFeed>(chatKeys.messageList('c1'))?.items[0]
        .content,
    ).toBe('消息-c1')
    expect(
      queryClient.getQueryData<MessageFeed>(chatKeys.messageList('c2'))?.items[0]
        .content,
    ).toBe('消息-c2')

    wrapper.unmount()
    queryClient.clear()
  })

  it('消息 Query 按 refetchInterval 轮询', async () => {
    vi.useFakeTimers()
    const queryClient = createQueryClient()
    api.fetchMessages.mockResolvedValue(feedFixture('c1', '你好'))

    const wrapper = mount(
      defineComponent({
        setup() {
          const { data } = useMessagesQuery('c1', { refetchInterval: 5000 })
          return () => h('span', data.value?.items.length ?? 0)
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await flushPromises()
    expect(api.fetchMessages).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(5000)
    await flushPromises()
    expect(api.fetchMessages.mock.calls.length).toBeGreaterThanOrEqual(2)

    wrapper.unmount()
    queryClient.clear()
  })

  it('发送消息后失效当前消息和会话列表缓存', async () => {
    const queryClient = createQueryClient()
    const invalidate = vi
      .spyOn(queryClient, 'invalidateQueries')
      .mockResolvedValue(undefined)
    api.sendMessage.mockResolvedValueOnce({ id: 'message-1' })

    const wrapper = mount(
      defineComponent({
        setup() {
          const { mutateAsync } = useSendMessageMutation()
          return () =>
            h(
              'button',
              {
                onClick: () => {
                  void mutateAsync({
                    conversationId: 'c1',
                    content: '你好',
                  }).catch(() => undefined)
                },
              },
              'send',
            )
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.sendMessage).toHaveBeenCalledWith({
        conversationId: 'c1',
        content: '你好',
      }),
    )
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: chatKeys.messageList('c1'),
      }),
    )
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: chatKeys.conversations(),
    })

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })

  it('创建会话后失效会话列表缓存', async () => {
    const queryClient = createQueryClient()
    const invalidate = vi
      .spyOn(queryClient, 'invalidateQueries')
      .mockResolvedValue(undefined)
    api.openConversation.mockResolvedValueOnce({ id: 'c3' })

    const wrapper = mount(
      defineComponent({
        setup() {
          const { mutateAsync } = useOpenConversationMutation()
          return () =>
            h(
              'button',
              {
                onClick: () => {
                  void mutateAsync({ petId: 'pet-1' }).catch(() => undefined)
                },
              },
              'open',
            )
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: chatKeys.conversations(),
      }),
    )

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })
})
