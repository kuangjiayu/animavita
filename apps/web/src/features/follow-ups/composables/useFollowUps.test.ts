import type { App } from 'vue'
import { defineComponent, h, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { followUpKeys } from '../api/follow-up.queries'
import {
  useMyFollowUpsQuery,
  usePetFollowUpsQuery,
  useSubmitFollowUpMutation,
} from './useFollowUps'
import type { FollowUp } from '../types/follow-up.types'

const api = vi.hoisted(() => ({
  fetchMyFollowUps: vi.fn(),
  fetchPetFollowUps: vi.fn(),
  submitFollowUp: vi.fn(),
}))

vi.mock('../api/follow-up.api', () => api)

function followUpFixture(id: string, status: FollowUp['status']): FollowUp {
  return {
    id,
    petId: 'pet-1',
    petName: 'Luna',
    dueAt: '2026-01-01T00:00:00.000Z',
    status,
    note: '',
    photos: [],
    completedAt: null,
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

describe('useFollowUps', () => {
  beforeEach(() => {
    api.fetchMyFollowUps.mockReset()
    api.fetchPetFollowUps.mockReset()
    api.submitFollowUp.mockReset()
  })

  it('我的回访列表由 Query 拉取', async () => {
    const queryClient = createQueryClient()
    api.fetchMyFollowUps.mockResolvedValueOnce([
      followUpFixture('f1', 'open'),
    ])

    const wrapper = mount(
      defineComponent({
        setup() {
          const { data } = useMyFollowUpsQuery()

          return () =>
            h('span', data.value?.[0]?.petName ?? 'loading')
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await vi.waitFor(() =>
      expect(api.fetchMyFollowUps).toHaveBeenCalledTimes(1),
    )
    await vi.waitFor(() => expect(wrapper.text()).toBe('Luna'))

    wrapper.unmount()
    queryClient.clear()
  })

  it('宠物回访在 isOwner 条件满足前不会请求', async () => {
    const queryClient = createQueryClient()
    const enabled = ref(false)
    api.fetchPetFollowUps.mockResolvedValueOnce([
      followUpFixture('f1', 'done'),
    ])

    const wrapper = mount(
      defineComponent({
        setup() {
          const { data } = usePetFollowUpsQuery('pet-1', enabled)

          return () =>
            h('span', String(data.value?.length ?? 'loading'))
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await flushPromises()
    expect(api.fetchPetFollowUps).not.toHaveBeenCalled()

    enabled.value = true
    await vi.waitFor(() =>
      expect(api.fetchPetFollowUps).toHaveBeenCalledWith('pet-1'),
    )
    await vi.waitFor(() => expect(wrapper.text()).toBe('1'))

    wrapper.unmount()
    queryClient.clear()
  })

  it('提交回访后失效全部回访缓存', async () => {
    const queryClient = createQueryClient()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    api.submitFollowUp.mockResolvedValueOnce({
      id: 'f1',
      status: 'done',
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          const { mutateAsync } = useSubmitFollowUpMutation()

          return () =>
            h(
              'button',
              {
                onClick: () => {
                  void mutateAsync({
                    id: 'f1',
                    note: '最近很好',
                    photos: ['/uploads/a.png'],
                  }).catch(() => undefined)
                },
              },
              'submit',
            )
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.submitFollowUp).toHaveBeenCalledWith('f1', {
        note: '最近很好',
        photos: ['/uploads/a.png'],
      }),
    )
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: followUpKeys.all,
      }),
    )

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })
})
