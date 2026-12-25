import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAdminPets, fetchAdminPosts } from './admin.api'

const api = vi.hoisted(() => ({ request: vi.fn() }))

vi.mock('../../../api', () => api)

describe('admin.api', () => {
  beforeEach(() => {
    api.request.mockReset()
  })

  it('没有关键词时直接请求列表地址', async () => {
    await fetchAdminPets()
    await fetchAdminPosts('   ')

    expect(api.request).toHaveBeenNthCalledWith(1, '/admin/pets')
    expect(api.request).toHaveBeenNthCalledWith(2, '/admin/posts')
  })

  it('关键词去空格并编码后作为 q 参数', async () => {
    await fetchAdminPets('  Luna 猫 ')
    await fetchAdminPosts('a&b')

    expect(api.request).toHaveBeenNthCalledWith(
      1,
      '/admin/pets?q=Luna%20%E7%8C%AB',
    )
    expect(api.request).toHaveBeenNthCalledWith(2, '/admin/posts?q=a%26b')
  })
})
