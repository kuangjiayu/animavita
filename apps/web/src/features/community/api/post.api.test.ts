import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createPost,
  createPostComment,
  deletePost,
  deletePostComment,
  fetchFavoritedPosts,
  fetchLikedPosts,
  fetchPostComments,
  fetchPostDetail,
  fetchPostFeed,
  fetchPostInteractions,
  setPostInteraction,
} from './post.api'

const api = vi.hoisted(() => ({
  request: vi.fn(),
}))

vi.mock('../../../api', () => api)

describe('post.api', () => {
  beforeEach(() => {
    api.request.mockReset()
  })

  it('首屏信息流带 limit 请求', async () => {
    await fetchPostFeed()

    expect(api.request).toHaveBeenCalledWith('/posts?limit=12')
  })

  it('加载更多时带上游标', async () => {
    await fetchPostFeed('next-1')

    expect(api.request).toHaveBeenCalledWith('/posts?limit=12&cursor=next-1')
  })

  it('点赞列表和收藏列表走独立接口', async () => {
    await fetchLikedPosts()
    await fetchFavoritedPosts()

    expect(api.request).toHaveBeenCalledWith('/posts/liked')
    expect(api.request).toHaveBeenCalledWith('/posts/favorited')
  })

  it('获取帖子详情、互动状态和评论', async () => {
    await fetchPostDetail('post-1')
    await fetchPostInteractions('post-1')
    await fetchPostComments('post-1')

    expect(api.request).toHaveBeenCalledWith('/posts/post-1')
    expect(api.request).toHaveBeenCalledWith('/posts/post-1/interactions')
    expect(api.request).toHaveBeenCalledWith('/posts/post-1/comments')
  })

  it.each([
    ['like', true, 'PUT'],
    ['like', false, 'DELETE'],
    ['favorite', true, 'PUT'],
    ['favorite', false, 'DELETE'],
  ] as const)(
    '%s active=%s 使用 %s',
    async (kind, active, method) => {
      await setPostInteraction('post-1', kind, active)

      expect(api.request).toHaveBeenCalledWith(`/posts/post-1/${kind}`, {
        method,
      })
    },
  )

  it('发表评论带上父评论 id', async () => {
    await createPostComment('post-1', 'hello', 'comment-1')

    expect(api.request).toHaveBeenCalledWith('/posts/post-1/comments', {
      method: 'POST',
      body: JSON.stringify({
        content: 'hello',
        parentId: 'comment-1',
      }),
    })
  })

  it('删除评论使用评论接口', async () => {
    await deletePostComment('post-1', 'comment-1')

    expect(api.request).toHaveBeenCalledWith(
      '/posts/post-1/comments/comment-1',
      { method: 'DELETE' },
    )
  })

  it('发帖提交 JSON，删帖使用对应接口', async () => {
    const input = { content: 'hello', images: ['/uploads/a.png'] }

    await createPost(input)
    await deletePost('post-1')

    expect(api.request).toHaveBeenCalledWith('/posts', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    expect(api.request).toHaveBeenCalledWith('/posts/post-1', {
      method: 'DELETE',
    })
  })
})
