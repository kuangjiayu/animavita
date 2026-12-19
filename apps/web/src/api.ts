/**
 * 接口基地址：
 * - 开发：apps/web/.env 里配 http://localhost:3001/api/v1
 * - 生产同域：构建时留空，走相对路径 /api/v1，由 Nginx 反代到后端
 * 注意空字符串也算「未配置」，不能用 ?? 直接兜底。
 */
const configuredBase = (import.meta.env.VITE_API_URL ?? '').trim()
const BASE = configuredBase || '/api/v1'

export { BASE }

export type ApiErrorCode = 'HTTP' | 'NETWORK' | 'TIMEOUT'

export class ApiError extends Error {
  status: number
  code: ApiErrorCode
  constructor(status: number, message: string, code: ApiErrorCode = 'HTTP') {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

// 普通 JSON 请求和刷新的超时；上传给更长的时间，避免大图在慢网络下被误杀
const REQUEST_TIMEOUT_MS = 15_000
const REFRESH_TIMEOUT_MS = 15_000
const UPLOAD_TIMEOUT_MS = 60_000

// 回调注册：api 层不 import store（否则循环依赖），只负责"出事时喊一声"
let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler
}

// access token 只存在内存；refresh token 和会话 id 在 HttpOnly Cookie 里。
let accessToken = ''

export function setAccessToken(token: string) {
  accessToken = token
}

export function getAccessToken(): string {
  return accessToken
}

function authHeader(): Record<string, string> {
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : {}
}

const CSRF_COOKIE = 'animavita_csrf'

function readCookie(name: string): string {
  if (typeof document === 'undefined') return ''
  const prefix = `${name}=`

  for (const part of document.cookie.split(';')) {
    const item = part.trim()
    if (!item.startsWith(prefix)) continue

    const value = item.slice(prefix.length)
    try {
      return decodeURIComponent(value)
    } catch {
      return value
    }
  }

  return ''
}

function csrfHeader(): Record<string, string> {
  const token = readCookie(CSRF_COOKIE)
  return token ? { 'X-CSRF-Token': token } : {}
}

/**
 * fetch 的统一超时和错误分类：
 * - 超时 -> ApiError(TIMEOUT)
 * - 网络错误 -> ApiError(NETWORK)
 * - 调用方主动取消 -> 保留原始 AbortError，便于上层区分取消和失败
 */
async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController()
  const callerSignal = init.signal
  const forwardAbort = () => controller.abort()

  if (callerSignal?.aborted) controller.abort()
  else callerSignal?.addEventListener('abort', forwardAbort, { once: true })

  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  try {
    return await fetch(url, {
      ...init,
      credentials: init.credentials ?? 'include',
      signal: controller.signal,
    })
  } catch (error) {
    if (timedOut) throw new ApiError(0, '请求超时，请稍后重试', 'TIMEOUT')
    if (callerSignal?.aborted) throw error
    throw new ApiError(0, '网络异常，请检查网络后重试', 'NETWORK')
  } finally {
    clearTimeout(timer)
    callerSignal?.removeEventListener('abort', forwardAbort)
  }
}

/** 用 HttpOnly refresh cookie 换新的 access token。不能走 request()，否则 401 时会递归刷新。 */
async function doRefresh(): Promise<void> {
  const csrf = readCookie(CSRF_COOKIE)

  if (!csrf) throw new ApiError(401, 'No active session')

  const res = await fetchWithTimeout(
    `${BASE}/auth/web/refresh`,
    {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrf },
    },
    REFRESH_TIMEOUT_MS,
  )

  if (!res.ok) throw new ApiError(res.status, 'Refresh failed')

  const data = (await res.json()) as { accessToken?: string }
  if (!data?.accessToken) throw new ApiError(401, 'Refresh failed')

  setAccessToken(data.accessToken)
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

/**
 * 页面启动时用 refresh cookie 恢复会话。
 * 没有会话（401/403）返回 null；网络错误向上抛，交给调用方决定怎么提示。
 */
export async function restoreSession(): Promise<string | null> {
  if (!readCookie(CSRF_COOKIE)) return null

  try {
    await refreshOnce()
    return accessToken
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      return null
    }
    throw error
  }
}

/**
 * 带着 token 的 401：刷新一次，让调用方重放。
 * request 与 upload 共用，避免两条路径对「该不该登出」判断不一致。
 * 返回 true 表示应该重放。
 */
async function recoverUnauthorized(carriesToken: boolean, retried: boolean): Promise<boolean> {
  // 登录接口的 401 是密码错，请求本身没带 token，不刷新也不登出
  if (!carriesToken) return false

  if (!retried) {
    try {
      await refreshOnce()
      return true
    } catch (e) {
      // 只有「刷新被服务端拒绝」才说明会话真的失效；
      // 网络抖动、超时这类失败不该把用户踢下线，交给调用方提示重试
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        onUnauthorized?.()
      }
      return false
    }
  }

  // 换过卡、重放仍是 401：新 token 也不被接受，会话确实失效了
  onUnauthorized?.()
  return false
}

async function exchange<T>(
  path: string,
  init: RequestInit,
  retried: boolean,
  retry: () => Promise<T>,
  timeoutMs: number,
): Promise<T> {
  // 顺序即优先级：调用方显式传入的头覆盖默认的 Authorization
  const headers = {
    ...authHeader(),
    ...(init.headers ?? {}),
  }
  const res = await fetchWithTimeout(BASE + path, { ...init, headers }, timeoutMs)
  const body = await res.json().catch(() => null)

  // 只有"带着 token 却被拒"才算会话失效；登录接口的 401 是密码错，不该跳转
  const carriesToken = Boolean((headers as Record<string, string>).Authorization)

  // 只对 401 刷新后重放一次；不自动重试网络错误或 5xx，避免非幂等写入被重复提交
  if (res.status === 401 && (await recoverUnauthorized(carriesToken, retried))) {
    return await retry()
  }

  if (!res.ok) throw new ApiError(res.status, body?.message ?? res.statusText)
  return body as T
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
  retried = false,
): Promise<T> {
  const headers = {
    'Content-Type': 'application/json',
    ...(init.headers ?? {}),
  }
  return exchange<T>(
    path,
    { ...init, headers },
    retried,
    () => request<T>(path, init, true),
    REQUEST_TIMEOUT_MS,
  )
}

/** 退出登录：服务端撤销会话并清 Cookie；无论请求结果如何都清掉内存 token。 */
export async function logoutWebSession(): Promise<void> {
  try {
    await request('/auth/web/logout', {
      method: 'POST',
      headers: csrfHeader(),
    })
  } finally {
    setAccessToken('')
  }
}

/** 把后端返回的相对路径（/uploads/x.png）拼成可用的绝对地址 */
export function assetUrl(path: string): string {
  if (!path || /^https?:\/\//.test(path)) return path
  const origin = BASE.replace(/\/api\/v1\/?$/, '')
  return `${origin}${path}`
}

/**
 * 文件上传。不能走 request()：multipart 的 Content-Type 必须由浏览器带 boundary 自动生成。
 * 401 刷新与 request() 相同，过期 token 会先换票再重传这一份 FormData。
 */
export async function upload<T>(path: string, form: FormData, retried = false): Promise<T> {
  return exchange<T>(
    path,
    { method: 'POST', body: form },
    retried,
    () => upload(path, form, true),
    UPLOAD_TIMEOUT_MS,
  )
}
