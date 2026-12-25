import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from './auth'
import { queryClient } from '../shared/api/query-client'

const api = vi.hoisted(() => ({
  request: vi.fn(),
  restoreSession: vi.fn(),
  setAccessToken: vi.fn(),
  logoutWebSession: vi.fn(),
}))

vi.mock('../api', () => api)

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    api.request.mockReset()
    api.restoreSession.mockReset()
    api.setAccessToken.mockReset()
    api.logoutWebSession.mockReset()
  })

  it('clears legacy localStorage tokens on startup but keeps the UI profile', () => {
    localStorage.setItem('token', 'old-access')
    localStorage.setItem('refreshToken', 'old-refresh')
    localStorage.setItem('sessionId', 'old-session')
    localStorage.setItem('name', 'Alice')

    const auth = useAuth()

    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('refreshToken')).toBeNull()
    expect(localStorage.getItem('sessionId')).toBeNull()
    expect(auth.name).toBe('Alice')
  })

  it('restores the access token from the cookie session only once', async () => {
    api.restoreSession.mockResolvedValue('restored-access')
    const auth = useAuth()

    await auth.initialize()
    await auth.initialize()

    expect(auth.token).toBe('restored-access')
    expect(api.restoreSession).toHaveBeenCalledTimes(1)
  })

  it('does not throw when session restoration fails', async () => {
    api.restoreSession.mockRejectedValue(new Error('network down'))
    const auth = useAuth()

    await expect(auth.initialize()).resolves.toBeUndefined()
    expect(auth.token).toBe('')
  })

  it('signIn uses the cookie endpoint and keeps the token in memory only', async () => {
    localStorage.setItem('role', 'owner')
    api.request.mockResolvedValue({ accessToken: 'new-access', name: 'Alice' })
    const clearCache = vi.spyOn(queryClient, 'clear')
    const auth = useAuth()

    await auth.signIn('alice@example.com', 'secret')

    expect(api.request).toHaveBeenCalledWith('/auth/web/signIn', {
      method: 'POST',
      body: JSON.stringify({
        email: 'alice@example.com',
        password: 'secret',
      }),
    })
    expect(auth.token).toBe('new-access')
    expect(auth.name).toBe('Alice')
    expect(auth.role).toBe('')
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('refreshToken')).toBeNull()
    expect(localStorage.getItem('sessionId')).toBeNull()
    expect(localStorage.getItem('role')).toBeNull()
    expect(api.setAccessToken).toHaveBeenCalledWith('new-access')
    expect(clearCache).toHaveBeenCalled()
    clearCache.mockRestore()
  })

  it('signOut clears local state even when the server logout fails', async () => {
    api.restoreSession.mockResolvedValue('access')
    api.logoutWebSession.mockRejectedValue(new Error('network down'))
    const clearCache = vi.spyOn(queryClient, 'clear')
    const auth = useAuth()
    await auth.initialize()

    await auth.signOut()

    expect(api.logoutWebSession).toHaveBeenCalledTimes(1)
    expect(auth.token).toBe('')
    expect(auth.name).toBe('')
    expect(auth.role).toBe('')
    expect(localStorage.getItem('name')).toBeNull()
    expect(localStorage.getItem('role')).toBeNull()
    expect(api.setAccessToken).toHaveBeenCalledWith('')
    expect(clearCache).toHaveBeenCalled()
    clearCache.mockRestore()
  })
})
