import type { App } from 'vue'
import { defineComponent, h, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { adoptionRequestKeys } from '../../adoption/api/adoption.queries'
import { postKeys } from '../../community/api/post.queries'
import { petKeys } from '../../pets/api/pet.queries'
import { reportKeys } from '../../reports/api/report.queries'
import { adminKeys } from '../api/admin.queries'
import {
  useAdminPetsQuery,
  useDeleteAdminPostMutation,
  useRemoveAdminPetMutation,
} from './useAdmin'

const api = vi.hoisted(() => ({
  fetchAdminPets: vi.fn(),
  fetchAdminPosts: vi.fn(),
}))
const domain = vi.hoisted(() => ({
  removePet: vi.fn(),
  deletePost: vi.fn(),
}))

vi.mock('../api/admin.api', () => api)
vi.mock('../../pets/api/pet.api', () => ({ removePet: domain.removePet }))
vi.mock('../../community/api/post.api', () => ({
  deletePost: domain.deletePost,
}))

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
      mutations: { retry: false },
    },
  })
}

function mutationHost(
  queryClient: QueryClient,
  useMutationHook: () => {
    mutateAsync: (input: never) => Promise<unknown>
  },
  input: unknown,
) {
  return mount(
    defineComponent({
      setup() {
        const { mutateAsync } = useMutationHook()
        return () =>
          h(
            'button',
            {
              onClick: () => {
                void mutateAsync(input as never).catch(() => undefined)
              },
            },
            'run',
          )
      },
    }),
    { global: { plugins: [queryPlugin(queryClient)] } },
  )
}

describe('useAdmin', () => {
  beforeEach(() => {
    api.fetchAdminPets.mockReset()
    api.fetchAdminPosts.mockReset()
    domain.removePet.mockReset()
    domain.deletePost.mockReset()
  })

  it('宠物列表只在对应 tab 启用，并使用去空格后的关键词为 key', async () => {
    const queryClient = createQueryClient()
    const keyword = ref('  Luna  ')
    const enabled = ref(true)
    api.fetchAdminPets.mockResolvedValue([])

    const wrapper = mount(
      defineComponent({
        setup() {
          const query = useAdminPetsQuery(keyword, enabled)
          return () => h('span', query.isSuccess.value ? 'ready' : 'loading')
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await vi.waitFor(() => expect(wrapper.text()).toBe('ready'))
    expect(api.fetchAdminPets).toHaveBeenCalledWith('Luna')
    expect(
      queryClient.getQueryData(adminKeys.pets('Luna')),
    ).toBeDefined()

    keyword.value = 'Rocky'
    api.fetchAdminPets.mockResolvedValue([])
    await vi.waitFor(() =>
      expect(api.fetchAdminPets).toHaveBeenCalledWith('Rocky'),
    )

    wrapper.unmount()
    queryClient.clear()
  })

  it('下架宠物只失效宠物、管理宠物和领养域', async () => {
    const queryClient = createQueryClient()
    const invalidate = vi
      .spyOn(queryClient, 'invalidateQueries')
      .mockResolvedValue(undefined)
    domain.removePet.mockResolvedValueOnce(undefined)

    const wrapper = mutationHost(
      queryClient,
      useRemoveAdminPetMutation as never,
      'pet-1',
    )
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: adoptionRequestKeys.all,
      }),
    )
    expect(invalidate).toHaveBeenCalledWith({ queryKey: petKeys.all })
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: adminKeys.petsRoot(),
    })
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: reportKeys.all })
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: postKeys.all })

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })

  it('删除帖子后失效管理列表、社区和举报预览缓存', async () => {
    const queryClient = createQueryClient()
    queryClient.setQueryData(postKeys.detail('post-1'), { id: 'post-1' })
    const invalidate = vi
      .spyOn(queryClient, 'invalidateQueries')
      .mockResolvedValue(undefined)
    const remove = vi.spyOn(queryClient, 'removeQueries')
    domain.deletePost.mockResolvedValueOnce(undefined)

    const wrapper = mutationHost(
      queryClient,
      useDeleteAdminPostMutation as never,
      'post-1',
    )
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: reportKeys.all }),
    )
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: adminKeys.postsRoot(),
    })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: postKeys.all })
    expect(remove).toHaveBeenCalledWith({
      queryKey: postKeys.detail('post-1'),
    })
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: petKeys.all })

    remove.mockRestore()
    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })
})
