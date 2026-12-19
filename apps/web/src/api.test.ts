import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  getAccessToken,
  logoutWebSession,
  request,
  restoreSession,
  setAccessToken,
  setUnauthorizedHandler,
  upload,
} from './api'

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
  setAccessToken('old-access')
  localStorage.clear()
  document.cookie = 'animavita_csrf=old-csrf; path=/'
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
  it('200 直接返回解析后的 body，请求带上 credentials', async () => {
    fetchMock.mockResolvedValueOnce(response(200, { id: 'pet-1' }))

    const result = await request<{ id: string }>('/pets/pet-1')

    expect(result).toEqual({ id: 'pet-1' })
    expect(fetchMock.mock.calls[0][1].credentials).toBe('include')
    expect(unauthorizedCalls).toBe(0)
  })

  it('401 → 刷新 → 用新 token 重放并成功', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(response(200, { accessToken: 'new-access' }))
      .mockResolvedValueOnce(response(200, { id: 'pet-1' }))

    const result = await request<{ id: string }>('/pets/pet-1')

    expect(result).toEqual({ id: 'pet-1' })
    expect(getAccessToken()).toBe('new-access')
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('refreshToken')).toBeNull()
    expect(localStorage.getItem('sessionId')).toBeNull()
    expect(unauthorizedCalls).toBe(0)
    expect(fetchMock).toHaveBeenCalledTimes(3)

    const [refreshUrl, refreshInit] = fetchMock.mock.calls[1]
    expect(String(refreshUrl)).toContain('/auth/web/refresh')
    expect(refreshInit.method).toBe('POST')
    expect(refreshInit.credentials).toBe('include')
    expect(refreshInit.headers['X-CSRF-Token']).toBe('old-csrf')
  })

  it('没有 token 的 401 不刷新、不登出', async () => {
    setAccessToken('')
    fetchMock.mockResolvedValueOnce(response(401, { message: 'wrong password' }))

    await expect(request('/auth/web/signIn', { method: 'POST' })).rejects.toBeInstanceOf(
      ApiError,
    )
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(unauthorizedCalls).toBe(0)
  })

  it('重放之后仍然 401 时登出', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(response(200, { accessToken: 'new-access' }))
      .mockResolvedValueOnce(response(401, { message: 'still unauthorized' }))

    await expect(request('/pets/pet-1')).rejects.toBeInstanceOf(ApiError)
    expect(unauthorizedCalls).toBe(1)
  })

  it('刷新被服务端拒绝时登出', async () => {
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
      if (url.includes('/auth/web/refresh')) {
        refreshCalls += 1
        await new Promise((resolve) => setTimeout(resolve, 10))
        return response(200, { accessToken: 'new-access' })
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
      .mockResolvedValueOnce(response(200, { accessToken: 'new-access' }))
      .mockResolvedValueOnce(response(200, { url: '/uploads/a.png' }))

    const result = await upload<{ url: string }>('/pets/photos', new FormData())

    expect(result).toEqual({ url: '/uploads/a.png' })
    expect(getAccessToken()).toBe('new-access')
    expect(unauthorizedCalls).toBe(0)
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[2][1].headers.Authorization).toBe(
      'Bearer new-access',
    )
  })

  it('刷新被服务端拒绝时登出', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(response(401, { message: 'refresh expired' }))

    await expect(upload('/pets/photos', new FormData())).rejects.toBeInstanceOf(
      ApiError,
    )
    expect(unauthorizedCalls).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(String(fetchMock.mock.calls[1][0])).toContain('/auth/web/refresh')
  })

  it('重传之后仍然 401 时登出', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockResolvedValueOnce(response(200, { accessToken: 'new-access' }))
      .mockResolvedValueOnce(response(401, { message: 'still unauthorized' }))

    await expect(upload('/pets/photos', new FormData())).rejects.toBeInstanceOf(
      ApiError,
    )
    expect(unauthorizedCalls).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('刷新遇到网络错误时不登出', async () => {
    fetchMock
      .mockResolvedValueOnce(response(401, { message: 'expired' }))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))

    await expect(upload('/pets/photos', new FormData())).rejects.toBeInstanceOf(
      ApiError,
    )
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
      if (url.includes('/auth/web/refresh')) {
        refreshCalls += 1
        await new Promise((resolve) => setTimeout(resolve, 10))
        return response(200, { accessToken: 'new-access' })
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

describe('cookie session', () => {
  it('restoreSession 用 cookie 恢复 access token', async () => {
    setAccessToken('')
    fetchMock.mockResolvedValueOnce(response(200, { accessToken: 'restored' }))

    await expect(restoreSession()).resolves.toBe('restored')
    expect(getAccessToken()).toBe('restored')

    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toContain('/auth/web/refresh')
    expect(init.method).toBe('POST')
    expect(init.credentials).toBe('include')
    expect(init.headers['X-CSRF-Token']).toBe('old-csrf')
  })

  it('restoreSession 在没有 CSRF cookie 时不发请求', async () => {
    setAccessToken('')
    document.cookie =
      'animavita_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'

    await expect(restoreSession()).resolves.toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('restoreSession 遇到 401 返回 null 而不是让调用方崩溃', async () => {
    setAccessToken('')
    fetchMock.mockResolvedValueOnce(response(401, { message: 'expired' }))

    await expect(restoreSession()).resolves.toBeNull()
  })

  it('logoutWebSession 带 token 和 CSRF 调用服务端，并清掉内存 token', async () => {
    fetchMock.mockResolvedValueOnce(response(200, { message: 'ok' }))

    await logoutWebSession()

    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toContain('/auth/web/logout')
    expect(init.method).toBe('POST')
    expect(init.credentials).toBe('include')
    expect(init.headers.Authorization).toBe('Bearer old-access')
    expect(init.headers['X-CSRF-Token']).toBe('old-csrf')
    expect(getAccessToken()).toBe('')
  })
})
