import { defineStore } from 'pinia'
import { ref } from 'vue'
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

  async function signIn(email: string, password: string) {
    const body = JSON.stringify({ email, password })
    const data = await request<Session>('/auth/signIn', { method: 'POST', body })
    token.value = data.accessToken
    name.value = data.name
    localStorage.setItem('token', data.accessToken)
    localStorage.setItem('name', data.name)
  }

  function signOut() {
    token.value = ''
    name.value = ''
    localStorage.removeItem('token')
    localStorage.removeItem('name')
  }

  return { token, name, signIn, signOut }
})
