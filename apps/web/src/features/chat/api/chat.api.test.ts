import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fetchConversations,
  fetchMessages,
  openConversation,
  sendMessage,
} from './chat.api'

const api = vi.hoisted(() => ({
  request: vi.fn(),
}))

vi.mock('../../../api', () => api)

describe('chat.api', () => {
  beforeEach(() => {
    api.request.mockReset()
  })

  it('获取会话列表', async () => {
    await fetchConversations()

    expect(api.request).toHaveBeenCalledWith('/chat/conversations')
  })

  it('按会话 id 获取消息并编码路径参数', async () => {
    await fetchMessages('conversation/1')

    expect(api.request).toHaveBeenCalledWith(
      '/chat/conversations/conversation%2F1/messages',
    )
  })

  it('创建会话时发送 petId 和可选 adopterId', async () => {
    await openConversation({ petId: 'pet-1', adopterId: 'adopter-1' })

    expect(api.request).toHaveBeenCalledWith('/chat/conversations', {
      method: 'POST',
      body: JSON.stringify({ petId: 'pet-1', adopterId: 'adopter-1' }),
    })
  })

  it('发送消息只把 content 放进请求体', async () => {
    await sendMessage({ conversationId: 'c 1', content: '你好' })

    expect(api.request).toHaveBeenCalledWith(
      '/chat/conversations/c%201/messages',
      {
        method: 'POST',
        body: JSON.stringify({ content: '你好' }),
      },
    )
  })
})
