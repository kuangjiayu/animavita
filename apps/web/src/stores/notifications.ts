import { defineStore } from 'pinia'
import { ref } from 'vue'
import { request } from '../api'

export const useNotifications = defineStore('notifications', () => {
  const unreadCount = ref(0)

  async function refreshUnread() {
    try {
      const data = await request<{ unreadCount: number }>('/notifications/unread-count')
      unreadCount.value = data.unreadCount
    } catch {
      // 未登录或网络失败时静默，不打扰用户
    }
  }

  async function markAllRead() {
    await request<{ unreadCount: number }>('/notifications/read-all', { method: 'POST' })
    unreadCount.value = 0
  }

  return { unreadCount, refreshUnread, markAllRead }
})
