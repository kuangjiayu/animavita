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

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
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

  if (res.status === 401 && carriesToken) {
    onUnauthorized?.()
  }

  if (!res.ok) throw new ApiError(res.status, body?.message ?? res.statusText)
  return body as T
}
