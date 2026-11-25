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

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = { 'Content-Type': 'application/json', ...(init.headers ?? {}) }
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
