const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// 回调注册：api 层不 import store（否则循环依赖），只负责"出事时喊一声"
let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler
}

// 从浏览器存储里取 token；没有就返回空对象。
// 为什么不从 pinia 取：api 不能 import store（循环依赖），而 localStorage 由 signIn/signOut 同步维护。
function authHeader(): Record<string, string> {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

type Tokens = { accessToken: string; refreshToken: string; sessionId: string }

function saveTokens(tokens: Tokens) {
  localStorage.setItem('token', tokens.accessToken)
  // 后端会轮换 refresh token（旧的立即失效），所以必须覆盖
  localStorage.setItem('refreshToken', tokens.refreshToken)
  localStorage.setItem('sessionId', tokens.sessionId)
}

/** 用 refreshToken 换一套新令牌。故意用裸 fetch：走 request() 会在 401 时递归。 */
async function doRefresh(): Promise<void> {
  const refreshToken = localStorage.getItem('refreshToken')
  const sessionId = localStorage.getItem('sessionId')

  if (!refreshToken || !sessionId) {
    throw new ApiError(401, 'No refresh token')
  }

  const res = await fetch(`${BASE}/auth/refresh`, {
    headers: {
      Authorization: `Bearer ${refreshToken}`,
      'session-id': sessionId,
    },
  })

  if (!res.ok) throw new ApiError(res.status, 'Refresh failed')

  saveTokens((await res.json()) as Tokens)
}

// single-flight：并发多个 401 时只发一次刷新，其余请求复用同一个 Promise
let refreshing: Promise<void> | null = null

function refreshOnce(): Promise<void> {
  if (!refreshing) {
    refreshing = doRefresh().finally(() => {
      refreshing = null // 无论成败都要清空，否则失败后永远拿旧 Promise
    })
  }
  return refreshing
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
  retried = false,
): Promise<T> {
  // 顺序即优先级：默认值在前，调用方显式传入的在后（后写覆盖前写）
  const headers = {
    'Content-Type': 'application/json',
    ...authHeader(),
    ...(init.headers ?? {}),
  }
  const res = await fetch(BASE + path, { ...init, headers })
  const body = await res.json().catch(() => null)

  // 只有"带着 token 却被拒"才算会话失效；登录接口的 401 是密码错，不该跳转
  const carriesToken = Boolean((headers as Record<string, string>).Authorization)

  if (res.status === 401 && carriesToken && !retried) {
    try {
      await refreshOnce()
      // 换到新 token 后重放一次原请求（retried=true 防止无限循环）
      return await request<T>(path, init, true)
    } catch {
      onUnauthorized?.()
    }
  }

  if (!res.ok) throw new ApiError(res.status, body?.message ?? res.statusText)
  return body as T
}

/** 把后端返回的相对路径（/uploads/x.png）拼成可用的绝对地址 */
export function assetUrl(path: string): string {
  if (!path || /^https?:\/\//.test(path)) return path
  const origin = BASE.replace(/\/api\/v1\/?$/, '')
  return `${origin}${path}`
}

/**
 * 文件上传：不能复用 request()，因为 multipart 的 Content-Type
 * 必须由浏览器带 boundary 自动生成，手写会破坏解析。
 */
export async function upload<T>(path: string, form: FormData): Promise<T> {
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: authHeader(),
    body: form,
  })

  const body = await res.json().catch(() => null)

  if (res.status === 401) {
    onUnauthorized?.()
  }

  if (!res.ok) throw new ApiError(res.status, body?.message ?? res.statusText)
  return body as T
}
