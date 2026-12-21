import type { App } from 'vue'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { postKeys } from '../api/post.queries'
import {
  useCreatePostCommentMutation,
  useDeletePostCommentMutation,
} from './usePostComments'

const api = vi.hoisted(() => ({
  createPostComment: vi.fn(),
  deletePostComment: vi.fn(),
  fetchPostComments: vi.fn(),
}))

vi.mock('../api/post.api', () => api)

function queryPlugin(queryClient: QueryClient) {
  return {
    install(app: App) {
      app.use(VueQueryPlugin, { queryClient })
    },
  }
}

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
    },
  })
}

describe('post comments mutations', () => {
  beforeEach(() => {
    api.createPostComment.mockReset()
    api.deletePostComment.mockReset()
  })

  it('发表评论后失效评论、互动和帖子列表缓存', async () => {
    const queryClient = createQueryClient()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    api.createPostComment.mockResolvedValueOnce({ id: 'comment-1' })

    const wrapper = mount(
      defineComponent({
        setup() {
          const { mutateAsync } = useCreatePostCommentMutation()

          return () =>
            h(
              'button',
              {
                onClick: () => {
                  void mutateAsync({
                    postId: 'post-1',
                    content: 'hello',
                    parentId: 'root-1',
                  }).catch(() => undefined)
                },
              },
              'comment',
            )
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.createPostComment).toHaveBeenCalledWith(
        'post-1',
        'hello',
        'root-1',
      ),
    )
    await vi.waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: postKeys.comments('post-1'),
      })
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: postKeys.interactions('post-1'),
      })
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: postKeys.lists(),
      })
    })

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })

  it('删除评论后同样刷新评论与互动计数', async () => {
    const queryClient = createQueryClient()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    api.deletePostComment.mockResolvedValueOnce(undefined)

    const wrapper = mount(
      defineComponent({
        setup() {
          const { mutateAsync } = useDeletePostCommentMutation()

          return () =>
            h(
              'button',
              {
                onClick: () => {
                  void mutateAsync({
                    postId: 'post-1',
                    commentId: 'comment-1',
                  }).catch(() => undefined)
                },
              },
              'delete',
            )
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.deletePostComment).toHaveBeenCalledWith(
        'post-1',
        'comment-1',
      ),
    )
    await vi.waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: postKeys.comments('post-1'),
      })
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: postKeys.interactions('post-1'),
      })
    })

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })
})
