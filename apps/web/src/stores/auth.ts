import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { request } from '../api'

type Session = {
  accessToken: string
  refreshToken: string
  name: string
  sessionId: string
}

export const useAuth = defineStore('auth', () => {
  const token = ref(localStorage.getItem('token') ?? '')
  const name = ref(localStorage.getItem('name') ?? '')
  const role = ref(localStorage.getItem('role') ?? '')

  // 角色决定列表页展示什么：owner 看自己发布的，adopter 看附近的
  async function loadRole() {
    if (role.value) return role.value
    const me = await request<{ name: string; role: string }>('/auth/me')
    role.value = me.role ?? ''
    localStorage.setItem('role', role.value)
    return role.value
  }

  /** 登录/注册成功后统一写会话：内存 + 本地存储 */
  function applySession(data: Session) {
    token.value = data.accessToken
    name.value = data.name

    // 换账号时必须清掉上一次的角色缓存：
    // role 有「有值就直接用」的短路，不清会让 adopter 登录后仍按 owner 的视角渲染页面。
    role.value = ''
    localStorage.removeItem('role')

    localStorage.setItem('token', data.accessToken)
    localStorage.setItem('name', data.name)
    // 刷新会话要用：refreshToken 换新 access token，sessionId 定位服务端会话
    localStorage.setItem('refreshToken', data.refreshToken)
    localStorage.setItem('sessionId', data.sessionId)
  }

  async function signIn(email: string, password: string) {
    const body = JSON.stringify({ email, password })
    const data = await request<Session>('/auth/signIn', { method: 'POST', body })
    applySession(data)
  }

  async function signOut() {
    // 先让服务端撤销会话（删除 session、使 refreshToken 失效），再清本地
    try {
      await request('/auth/logout')
    } catch {
      // 网络失败也要让本地登出，否则用户被困住
    }

    token.value = ''
    name.value = ''
    role.value = ''
    localStorage.removeItem('token')
    localStorage.removeItem('name')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('sessionId')
    localStorage.removeItem('role')
  }

  // JWT 的 payload 是 base64url（不是加密），可以直接解出 sub = 当前用户 id
  const userId = computed(() => {
    const payload = token.value.split('.')[1]
    if (!payload) return ''
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(json).sub as string
  })

  return { token, name, role, userId, loadRole, applySession, signIn, signOut }
})
