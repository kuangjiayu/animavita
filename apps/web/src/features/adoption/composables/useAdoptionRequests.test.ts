import type { App } from 'vue'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { petKeys } from '../../pets/api/pet.queries'
import { adoptionRequestKeys } from '../api/adoption.queries'
import { useAdoptionRequestTransitionMutation } from './useAdoptionRequests'
import type {
  AdoptionAction,
  AdoptionRequest,
  AdoptionRequestDetail,
} from '../types/adoption.types'

const api = vi.hoisted(() => ({
  fetchMyAdoptionRequests: vi.fn(),
  fetchAdoptionRequestDetail: vi.fn(),
  transitionAdoptionRequest: vi.fn(),
}))

vi.mock('../api/adoption.api', () => api)

function requestFixture(
  id: string,
  overrides: Partial<AdoptionRequest> = {},
): AdoptionRequest {
  return {
    id,
    petId: 'pet-1',
    adopterId: 'adopter-1',
    status: 'pending',
    denialReason: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    pet: {
      id: 'pet-1',
      name: 'Luna',
      breed: 'Border Collie',
      type: 'dog',
      owner: { id: 'owner-1', name: 'Owner' },
    },
    adopter: { id: 'adopter-1', name: 'Alice' },
    ...overrides,
  }
}

function detailFixture(): AdoptionRequestDetail {
  return {
    id: 'req-1',
    status: 'pending',
    denialReason: null,
    pet: {
      id: 'pet-1',
      name: 'Luna',
      breed: 'Border Collie',
      photo: '',
    },
    adopter: {
      id: 'adopter-1',
      name: 'Alice',
      reputation: {
        score: 100,
        missedCount: 0,
        completedCount: 0,
        pendingCount: 0,
      },
    },
    questionnaire: {
      housing: 'own',
      hasExperience: false,
      dailyHours: 4,
      familyAgreed: true,
      note: '',
    },
  }
}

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

function mountTransition(
  queryClient: QueryClient,
  variables: { id: string; action: AdoptionAction },
) {
  return mount(
    defineComponent({
      setup() {
        const { mutateAsync } = useAdoptionRequestTransitionMutation()

        return () =>
          h(
            'button',
            {
              onClick: () => {
                void mutateAsync(variables).catch(() => undefined)
              },
            },
            'run',
          )
      },
    }),
    { global: { plugins: [queryPlugin(queryClient)] } },
  )
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
    },
  })
}

describe('useAdoptionRequestTransitionMutation', () => {
  beforeEach(() => {
    api.transitionAdoptionRequest.mockReset()
  })

  it('同意申请时先乐观更新列表和详情，成功后使相关缓存失效', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(adoptionRequestKeys.list(), [
      requestFixture('req-1'),
      requestFixture('req-2'),
    ])
    queryClient.setQueryData(
      adoptionRequestKeys.detail('req-1'),
      detailFixture(),
    )
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const pending = deferred<void>()
    api.transitionAdoptionRequest.mockReturnValueOnce(pending.promise)

    const wrapper = mountTransition(queryClient, {
      id: 'req-1',
      action: 'accept',
    })
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.transitionAdoptionRequest).toHaveBeenCalledWith(
        'req-1',
        'accept',
      ),
    )
    await vi.waitFor(() => {
      const list = queryClient.getQueryData<AdoptionRequest[]>(
        adoptionRequestKeys.list(),
      )
      expect(list?.[0].status).toBe('accepted')
      expect(list?.[1].status).toBe('pending')
      expect(
        queryClient.getQueryData<AdoptionRequestDetail>(
          adoptionRequestKeys.detail('req-1'),
        )?.status,
      ).toBe('accepted')
    })

    pending.resolve()
    await vi.waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: adoptionRequestKeys.list(),
      })
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: adoptionRequestKeys.details(),
      })
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: petKeys.all,
      })
    })

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })

  it('请求失败时回滚列表和详情的状态', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(adoptionRequestKeys.list(), [
      requestFixture('req-1'),
    ])
    queryClient.setQueryData(
      adoptionRequestKeys.detail('req-1'),
      detailFixture(),
    )
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const pending = deferred<void>()
    api.transitionAdoptionRequest.mockReturnValueOnce(pending.promise)

    const wrapper = mountTransition(queryClient, {
      id: 'req-1',
      action: 'deny',
    })
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.transitionAdoptionRequest).toHaveBeenCalledWith(
        'req-1',
        'deny',
      ),
    )
    await vi.waitFor(() => {
      expect(
        queryClient.getQueryData<AdoptionRequest[]>(
          adoptionRequestKeys.list(),
        )?.[0].status,
      ).toBe('denied')
      expect(
        queryClient.getQueryData<AdoptionRequestDetail>(
          adoptionRequestKeys.detail('req-1'),
        )?.status,
      ).toBe('denied')
    })

    pending.reject(new Error('conflict'))
    await vi.waitFor(() => {
      expect(
        queryClient.getQueryData<AdoptionRequest[]>(
          adoptionRequestKeys.list(),
        )?.[0].status,
      ).toBe('pending')
      expect(
        queryClient.getQueryData<AdoptionRequestDetail>(
          adoptionRequestKeys.detail('req-1'),
        )?.status,
      ).toBe('pending')
    })
    expect(invalidate).not.toHaveBeenCalledWith({
      queryKey: petKeys.all,
    })

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })
})
