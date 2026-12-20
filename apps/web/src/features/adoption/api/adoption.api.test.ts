import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fetchAdoptionRequestDetail,
  fetchMyAdoptionRequests,
  transitionAdoptionRequest,
} from './adoption.api'

const api = vi.hoisted(() => ({
  request: vi.fn(),
}))

vi.mock('../../../api', () => api)

describe('adoption.api', () => {
  beforeEach(() => {
    api.request.mockReset()
  })

  it('获取当前用户的申请列表', async () => {
    await fetchMyAdoptionRequests()

    expect(api.request).toHaveBeenCalledWith('/adoption-requests/my')
  })

  it('获取单条申请详情', async () => {
    await fetchAdoptionRequestDetail('req-1')

    expect(api.request).toHaveBeenCalledWith('/adoption-requests/req-1')
  })

  it.each(['accept', 'deny', 'cancel'] as const)(
    '用 PATCH 执行 %s',
    async (action) => {
      await transitionAdoptionRequest('req-1', action)

      expect(api.request).toHaveBeenCalledWith(
        `/adoption-requests/req-1/${action}`,
        { method: 'PATCH' },
      )
    },
  )
})
