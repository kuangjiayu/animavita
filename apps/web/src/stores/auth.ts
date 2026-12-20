import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  request,
  restoreSession,
  setAccessToken,
  logoutWebSession,
} from '../api'
import { queryClient } from '../shared/api/query-client'

type Session = {
  accessToken: string
  name: string
}

const LEGACY_TOKEN_KEYS = ['token', 'refreshToken', 'sessionId']
const PROFILE_KEYS = ['name', 'role']

export const useAuth = defineStore('auth', () => {
  const token = ref('')
  const name = ref(localStorage.getItem('name') ?? '')
  const role = ref(localStorage.getItem('role') ?? '')

  let initialized = false
  let initializing: Promise<void> | null = null

  // 之前版本把 access / refresh token 放在 localStorage，升级后立即清理
  for (const key of LEGACY_TOKEN_KEYS) localStorage.removeItem(key)

  /**
   * 页面启动时用 HttpOnly refresh cookie 恢复会话。
   * 没有会话时保持未登录；网络异常也不会调用 unauthorizedHandler。
   */
  async function initialize() {
    if (initialized) return
    if (!initializing) {
      initializing = (async () => {
        try {
          const restored = await restoreSession()
          if (restored) token.value = restored
        } catch {
          // 保持未登录状态；Cookie 没有被清掉，下次刷新页面仍可重试
        } finally {
          initialized = true
          initializing = null
        }
      })()
    }
    await initializing
  }

  // 角色决定列表页展示什么：owner 看自己发布的，adopter 看附近的
  async function loadRole() {
    if (role.value) return role.value
    const me = await request<{ name: string; role: string }>('/auth/me')
    name.value = me.name ?? name.value
    role.value = me.role ?? ''
    localStorage.setItem('name', name.value)
    localStorage.setItem('role', role.value)
    return role.value
  }

  /** 登录/注册成功后写入内存会话；token 不落地到 localStorage */
  function applySession(data: Session) {
    // 会话变更时清掉上一个账号的服务端数据缓存
    queryClient.clear()
    token.value = data.accessToken
    name.value = data.name
    setAccessToken(data.accessToken)

    // 换账号时必须清掉上一次的角色缓存，否则 adopter 登录后仍按 owner 视角渲染
    role.value = ''
    localStorage.removeItem('role')
    localStorage.setItem('name', data.name)
  }

  async function signIn(email: string, password: string) {
    const body = JSON.stringify({ email, password })
    const data = await request<Session>('/auth/web/signIn', {
      method: 'POST',
      body,
    })
    applySession(data)
  }

  function clearSession() {
    queryClient.clear()
    token.value = ''
    name.value = ''
    role.value = ''
    setAccessToken('')

    for (const key of [...LEGACY_TOKEN_KEYS, ...PROFILE_KEYS]) {
      localStorage.removeItem(key)
    }
  }

  async function signOut() {
    // 先让服务端撤销会话并清 Cookie；网络失败也要清掉本地状态
    try {
      await logoutWebSession()
    } catch {
      // 忽略：本地状态必须清空，避免用户被卡在已登录界面
    }
    clearSession()
  }

  // JWT 的 payload 是 base64url（不是加密），可以直接解出 sub = 当前用户 id
  const userId = computed(() => {
    const payload = token.value.split('.')[1]
    if (!payload) return ''
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json).sub as string
  })

  return {
    token,
    name,
    role,
    userId,
    initialize,
    loadRole,
    applySession,
    signIn,
    signOut,
    clearSession,
  }
})
