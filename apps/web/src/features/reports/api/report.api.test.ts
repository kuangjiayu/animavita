import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createReport,
  fetchPendingReportCount,
  fetchReports,
  handleReport,
} from './report.api'

const api = vi.hoisted(() => ({ request: vi.fn() }))

vi.mock('../../../api', () => api)

describe('report.api', () => {
  beforeEach(() => {
    api.request.mockReset()
  })

  it('提交举报', async () => {
    const input = {
      targetType: 'post' as const,
      targetId: 'post-1',
      reason: 'spam' as const,
      detail: '广告',
    }

    await createReport(input)

    expect(api.request).toHaveBeenCalledWith('/reports', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  })

  it('获取举报列表与待处理数量', async () => {
    await fetchReports()
    await fetchPendingReportCount()

    expect(api.request).toHaveBeenNthCalledWith(1, '/reports')
    expect(api.request).toHaveBeenNthCalledWith(2, '/reports/pending-count')
  })

  it('处理举报时编码 id 并发送动作', async () => {
    await handleReport({ reportId: 'report/1', action: 'remove' })

    expect(api.request).toHaveBeenCalledWith('/reports/report%2F1/handle', {
      method: 'PATCH',
      body: JSON.stringify({ action: 'remove' }),
    })
  })
})
