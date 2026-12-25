import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
} from './notification.api'

const api = vi.hoisted(() => ({
  request: vi.fn(),
}))

vi.mock('../../../api', () => api)

describe('notification.api', () => {
  beforeEach(() => {
    api.request.mockReset()
  })

  it('首屏通知列表和带游标的下一屏', async () => {
    await fetchNotifications()
    await fetchNotifications('next-1')

    expect(api.request).toHaveBeenCalledWith('/notifications')
    expect(api.request).toHaveBeenCalledWith('/notifications?cursor=next-1')
  })

  it('获取未读数', async () => {
    await fetchUnreadNotificationCount()

    expect(api.request).toHaveBeenCalledWith('/notifications/unread-count')
  })

  it('全部已读使用 POST', async () => {
    await markAllNotificationsRead()

    expect(api.request).toHaveBeenCalledWith('/notifications/read-all', {
      method: 'POST',
    })
  })
})
