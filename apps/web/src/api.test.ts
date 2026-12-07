import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request, setUnauthorizedHandler } from './api'

const store = new Map<string, string>()

vi.stubGlobal('localStorage', {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, value),
  removeItem: (key: string) => void store.delete(key),
})

const fetchMock = vi.fn()
vi.stubGlobal('fetch', fetchMock)

function response(status: number, body: unknown = null): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

let unauthorizedCalls = 0

beforeEach(() => {
  store.clear()
  store.set('token', 'old-access')
  store.set('refreshToken', 'old-refresh')
  store.set('sessionId', 'session-1')
  unauthorizedCalls = 0
  fetchMock.mockReset()
  setUnauthorizedHandler(() => {
    unauthorizedCalls += 1
  })
})

describe('request', () => {
  it('200 直接返回解析后的 body', async () => {
    fetchMock.mockResolvedValueOnce(response(200, { id: 'pet-1' }))

    const result = await request<{ id: string }>('/pets/pet-1')

    expect(result).toEqual({ id: 'pet-1' })
    expect(unauthorizedCalls).toBe(0)
  })

  it('401 → 刷新 → 用新 token 重放并成功', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(
        response(200, { accessToken: 'new-access', refreshToken: 'new-refresh', sessionId: 'session-2' }),
      )
      .mockResolvedValueOnce(response(200, { id: 'pet-1' }))

    const result = await request<{ id: string }>('/pets/pet-1')

    expect(result).toEqual({ id: 'pet-1' })
    expect(store.get('token')).toBe('new-access')
    expect(unauthorizedCalls).toBe(0)
    // 原始请求 + 刷新 + 重放
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('重放之后仍然 401 时登出（本轮修复的缺口）', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(
        response(200, { accessToken: 'new-access', refreshToken: 'new-refresh', sessionId: 'session-2' }),
      )
      .mockResolvedValueOnce(response(401, { message: 'still unauthorized' }))

    await expect(request('/pets/pet-1')).rejects.toBeInstanceOf(ApiError)
    expect(unauthorizedCalls).toBe(1)
  })

  it('刷新被服务端拒绝（refreshToken 过期）时登出', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(response(401, { message: 'refresh expired' }))

    await expect(request('/pets/pet-1')).rejects.toBeInstanceOf(ApiError)
    expect(unauthorizedCalls).toBe(1)
  })

  it('刷新遇到网络错误时不登出，只把错误抛给调用方', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))

    await expect(request('/pets/pet-1')).rejects.toBeInstanceOf(ApiError)
    expect(unauthorizedCalls).toBe(0)
  })

  it('并发两个 401 只刷新一次，两个请求都重放成功', async () => {
    let refreshCalls = 0
    let businessCalls = 0

    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/auth/refresh')) {
        refreshCalls += 1
        await new Promise((resolve) => setTimeout(resolve, 10))
        return response(200, { accessToken: 'new-access', refreshToken: 'new-refresh', sessionId: 'session-2' })
      }

      businessCalls += 1
      return businessCalls <= 2 ? response(401, {}) : response(200, { ok: true })
    })

    const [a, b] = await Promise.all([request('/pets/a'), request('/pets/b')])

    expect(a).toEqual({ ok: true })
    expect(b).toEqual({ ok: true })
    expect(refreshCalls).toBe(1)
    expect(businessCalls).toBe(4)
  })
})
