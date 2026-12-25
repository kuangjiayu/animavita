import type { App } from 'vue'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { adminKeys } from '../../admin/api/admin.queries'
import { postKeys } from '../../community/api/post.queries'
import { reportKeys } from '../api/report.queries'
import {
  useCreateReportMutation,
  useHandleReportMutation,
  usePendingReportCountQuery,
} from './useReports'
import type { Report } from '../types/report.types'

const api = vi.hoisted(() => ({
  createReport: vi.fn(),
  fetchPendingReportCount: vi.fn(),
  fetchReports: vi.fn(),
  handleReport: vi.fn(),
}))

vi.mock('../api/report.api', () => api)

function reportFixture(id: string, status: Report['status']): Report {
  return {
    id,
    targetType: 'post',
    targetId: 'post-1',
    reason: 'spam',
    detail: '',
    reporterId: 'reporter-1',
    status,
    handledAction: null,
    handledAt: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    targetPreview: '测试帖子',
    targetExists: true,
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

function mutationHost(
  queryClient: QueryClient,
  useMutationHook: () => {
    mutateAsync: (input: never) => Promise<unknown>
  },
  input: unknown,
) {
  return mount(
    defineComponent({
      setup() {
        const { mutateAsync } = useMutationHook()
        return () =>
          h(
            'button',
            {
              onClick: () => {
                void mutateAsync(input as never).catch(() => undefined)
              },
            },
            'run',
          )
      },
    }),
    { global: { plugins: [queryPlugin(queryClient)] } },
  )
}

describe('useReports', () => {
  beforeEach(() => {
    api.createReport.mockReset()
    api.fetchPendingReportCount.mockReset()
    api.fetchReports.mockReset()
    api.handleReport.mockReset()
  })

  it('待处理数量由共享 Query 拉取', async () => {
    const queryClient = createQueryClient()
    api.fetchPendingReportCount.mockResolvedValueOnce({ count: 3 })

    const wrapper = mount(
      defineComponent({
        setup() {
          const { data } = usePendingReportCountQuery()
          return () => h('span', String(data.value?.count ?? 0))
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await vi.waitFor(() => expect(wrapper.text()).toBe('3'))
    wrapper.unmount()
    queryClient.clear()
  })

  it('提交举报后失效全部举报缓存', async () => {
    const queryClient = createQueryClient()
    const invalidate = vi
      .spyOn(queryClient, 'invalidateQueries')
      .mockResolvedValue(undefined)
    api.createReport.mockResolvedValueOnce({ id: 'r1' })

    const wrapper = mutationHost(
      queryClient,
      useCreateReportMutation as never,
      {
        targetType: 'post',
        targetId: 'post-1',
        reason: 'spam',
        detail: '',
      },
    )
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: reportKeys.all }),
    )

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })

  it('处理举报时先更新列表和角标，成功后失效举报与受影响内容', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(reportKeys.list(), [
      reportFixture('r1', 'pending'),
      reportFixture('r2', 'handled'),
    ])
    queryClient.setQueryData(reportKeys.pendingCount(), { count: 1 })

    let resolveRequest: (value: unknown) => void = () => undefined
    api.handleReport.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRequest = resolve
      }),
    )
    const invalidate = vi
      .spyOn(queryClient, 'invalidateQueries')
      .mockResolvedValue(undefined)

    const wrapper = mutationHost(
      queryClient,
      useHandleReportMutation as never,
      { reportId: 'r1', action: 'remove' },
    )
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() => expect(api.handleReport).toHaveBeenCalledTimes(1))
    expect(
      queryClient
        .getQueryData<Report[]>(reportKeys.list())
        ?.find((item) => item.id === 'r1'),
    ).toMatchObject({ status: 'handled', handledAction: 'remove' })
    expect(queryClient.getQueryData(reportKeys.pendingCount())).toEqual({
      count: 0,
    })

    resolveRequest({
      id: 'r1',
      status: 'handled',
      action: 'remove',
      handledAt: '2026-01-02T00:00:00.000Z',
    })

    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: postKeys.all }),
    )
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: adminKeys.postsRoot(),
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: reportKeys.all })

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })

  it('处理失败时回滚举报列表和待处理角标', async () => {
    const queryClient = createQueryClient()
    const original = [reportFixture('r1', 'pending')]
    queryClient.setQueryData(reportKeys.list(), original)
    queryClient.setQueryData(reportKeys.pendingCount(), { count: 1 })
    api.handleReport.mockRejectedValueOnce(new Error('处理失败'))
    const invalidate = vi
      .spyOn(queryClient, 'invalidateQueries')
      .mockResolvedValue(undefined)

    const wrapper = mutationHost(
      queryClient,
      useHandleReportMutation as never,
      { reportId: 'r1', action: 'dismiss' },
    )
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(queryClient.getQueryData(reportKeys.pendingCount())).toEqual({
        count: 1,
      }),
    )
    expect(queryClient.getQueryData(reportKeys.list())).toEqual(original)
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: reportKeys.all }),
    )
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: postKeys.all })

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })

  it('忽略举报只失效举报域，不误清社区缓存', async () => {
    const queryClient = createQueryClient()
    api.handleReport.mockResolvedValueOnce({
      id: 'r1',
      status: 'handled',
      action: 'dismiss',
      handledAt: '2026-01-02T00:00:00.000Z',
    })
    const invalidate = vi
      .spyOn(queryClient, 'invalidateQueries')
      .mockResolvedValue(undefined)

    const wrapper = mutationHost(
      queryClient,
      useHandleReportMutation as never,
      { reportId: 'r1', action: 'dismiss' },
    )
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: reportKeys.all }),
    )
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: postKeys.all })

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })
})
