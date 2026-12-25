import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fetchMyFollowUps,
  fetchPetFollowUps,
  submitFollowUp,
} from './follow-up.api'

const api = vi.hoisted(() => ({
  request: vi.fn(),
}))

vi.mock('../../../api', () => api)

describe('follow-up.api', () => {
  beforeEach(() => {
    api.request.mockReset()
  })

  it('获取我的回访列表', async () => {
    await fetchMyFollowUps()

    expect(api.request).toHaveBeenCalledWith('/follow-ups/my')
  })

  it('按宠物获取回访记录', async () => {
    await fetchPetFollowUps('pet-1')

    expect(api.request).toHaveBeenCalledWith('/pets/pet-1/follow-ups')
  })

  it('提交回访时发送备注和图片', async () => {
    await submitFollowUp('follow-up-1', {
      note: '最近很好',
      photos: ['/uploads/a.png'],
    })

    expect(api.request).toHaveBeenCalledWith(
      '/follow-ups/follow-up-1/submit',
      {
        method: 'POST',
        body: JSON.stringify({
          note: '最近很好',
          photos: ['/uploads/a.png'],
        }),
      },
    )
  })
})
