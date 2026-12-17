import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request, setUnauthorizedHandler, upload } from './api'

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

function hangingFetch(_url: string, init?: RequestInit): Promise<Response> {
  return new Promise((_, reject) => {
    init?.signal?.addEventListener('abort', () => {
      reject(new DOMException('The operation was aborted.', 'AbortError'))
    })
  })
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

afterEach(() => {
  vi.useRealTimers()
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

  it('网络失败归类为 NETWORK 错误', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    await expect(request('/pets/pet-1')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK',
    })
    expect(unauthorizedCalls).toBe(0)
  })

  it('请求超时归类为 TIMEOUT 错误', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation(hangingFetch)

    const pending = request('/pets/slow')
    const assertion = expect(pending).rejects.toMatchObject({
      status: 0,
      code: 'TIMEOUT',
    })
    await vi.advanceTimersByTimeAsync(120_000)
    await assertion
    expect(unauthorizedCalls).toBe(0)
  })

  it('调用方主动取消时保留 AbortError', async () => {
    const controller = new AbortController()
    fetchMock.mockImplementation(hangingFetch)

    const pending = request('/pets/slow', { signal: controller.signal })
    const assertion = expect(pending).rejects.toMatchObject({
      name: 'AbortError',
    })
    controller.abort()

    await assertion
    expect(unauthorizedCalls).toBe(0)
  })
})

describe('upload', () => {
  it('成功时不写死 Content-Type，让浏览器自己带 multipart boundary', async () => {
    fetchMock.mockResolvedValueOnce(response(200, { url: '/uploads/a.png' }))
    const form = new FormData()

    const result = await upload<{ url: string }>('/pets/photos', form)

    expect(result).toEqual({ url: '/uploads/a.png' })
    const [, init] = fetchMock.mock.calls[0]
    expect(init.method).toBe('POST')
    expect(init.body).toBe(form)
    expect(init.headers.Authorization).toBe('Bearer old-access')
    expect(init.headers['Content-Type']).toBeUndefined()
    expect(unauthorizedCalls).toBe(0)
  })

  it('401 → 刷新 → 用新 token 重传并成功', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(
        response(200, { accessToken: 'new-access', refreshToken: 'new-refresh', sessionId: 'session-2' }),
      )
      .mockResolvedValueOnce(response(200, { url: '/uploads/a.png' }))

    const result = await upload<{ url: string }>('/pets/photos', new FormData())

    expect(result).toEqual({ url: '/uploads/a.png' })
    expect(store.get('token')).toBe('new-access')
    expect(unauthorizedCalls).toBe(0)
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe('Bearer new-access')
  })

  it('刷新被服务端拒绝时登出', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(response(401, { message: 'refresh expired' }))

    await expect(upload('/pets/photos', new FormData())).rejects.toBeInstanceOf(ApiError)
    expect(unauthorizedCalls).toBe(1)
    // 先打到上传接口，再打刷新接口；不能在刷新之前就登出
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(String(fetchMock.mock.calls[1][0])).toContain('/auth/refresh')
  })

  it('重传之后仍然 401 时登出', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(
        response(200, { accessToken: 'new-access', refreshToken: 'new-refresh', sessionId: 'session-2' }),
      )
      .mockResolvedValueOnce(response(401, { message: 'still unauthorized' }))

    await expect(upload('/pets/photos', new FormData())).rejects.toBeInstanceOf(ApiError)
    expect(unauthorizedCalls).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('刷新遇到网络错误时不登出', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))

    await expect(upload('/pets/photos', new FormData())).rejects.toBeInstanceOf(ApiError)
    expect(unauthorizedCalls).toBe(0)
  })

  it('上传超时归类为 TIMEOUT 错误', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation(hangingFetch)

    const pending = upload('/uploads/image', new FormData())
    const assertion = expect(pending).rejects.toMatchObject({
      status: 0,
      code: 'TIMEOUT',
    })
    await vi.advanceTimersByTimeAsync(120_000)
    await assertion
    expect(unauthorizedCalls).toBe(0)
  })

  it('普通请求和上传同时 401 时只刷新一次', async () => {
    let refreshCalls = 0
    let requestCalls = 0
    let uploadCalls = 0

    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/auth/refresh')) {
        refreshCalls += 1
        await new Promise((resolve) => setTimeout(resolve, 10))
        return response(200, {
          accessToken: 'new-access',
          refreshToken: 'new-refresh',
          sessionId: 'session-2',
        })
      }

      if (url.includes('/uploads')) {
        uploadCalls += 1
        return uploadCalls === 1
          ? response(401, {})
          : response(200, { url: '/uploads/a.png' })
      }

      requestCalls += 1
      return requestCalls === 1
        ? response(401, {})
        : response(200, { id: 'pet-1' })
    })

    const [pet, uploaded] = await Promise.all([
      request<{ id: string }>('/pets/pet-1'),
      upload<{ url: string }>('/uploads/image', new FormData()),
    ])

    expect(pet).toEqual({ id: 'pet-1' })
    expect(uploaded).toEqual({ url: '/uploads/a.png' })
    expect(refreshCalls).toBe(1)
    expect(requestCalls).toBe(2)
    expect(uploadCalls).toBe(2)
  })
})
