import type { App } from 'vue'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useFavoriteMutation } from './usePetDetail'
import { petKeys } from '../api/pet.queries'

const api = vi.hoisted(() => ({
  fetchPetDetail: vi.fn(),
  fetchPetFavorite: vi.fn(),
  setPetFavorite: vi.fn(),
  applyForPet: vi.fn(),
}))

vi.mock('../api/pet.api', () => api)

function queryPlugin(queryClient: QueryClient) {
  return {
    install(app: App) {
      app.use(VueQueryPlugin, { queryClient })
    },
  }
}

function mountToggle(queryClient: QueryClient) {
  return mount(
    defineComponent({
      setup() {
        const { mutateAsync } = useFavoriteMutation()

        return () =>
          h(
            'button',
            {
              onClick: () => {
                void mutateAsync({ petId: 'pet-1', favorited: true }).catch(
                  () => undefined,
                )
              },
            },
            'toggle',
          )
      },
    }),
    { global: { plugins: [queryPlugin(queryClient)] } },
  )
}

describe('useFavoriteMutation', () => {
  beforeEach(() => {
    api.setPetFavorite.mockReset()
  })

  it('请求失败时回滚乐观收藏状态', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    })
    queryClient.setQueryData(petKeys.favorite('pet-1'), { favorited: false })
    api.setPetFavorite.mockRejectedValueOnce(new Error('network down'))

    const wrapper = mountToggle(queryClient)
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.setPetFavorite).toHaveBeenCalledWith('pet-1', true),
    )
    await vi.waitFor(() =>
      expect(queryClient.getQueryData(petKeys.favorite('pet-1'))).toEqual({
        favorited: false,
      }),
    )

    wrapper.unmount()
    queryClient.clear()
  })

  it('请求成功后保留状态并使收藏列表失效', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    })
    queryClient.setQueryData(petKeys.favorite('pet-1'), { favorited: false })
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    api.setPetFavorite.mockResolvedValueOnce(undefined)

    const wrapper = mountToggle(queryClient)
    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.setPetFavorite).toHaveBeenCalledWith('pet-1', true),
    )
    await vi.waitFor(() =>
      expect(queryClient.getQueryData(petKeys.favorite('pet-1'))).toEqual({
        favorited: true,
      }),
    )
    await vi.waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: petKeys.favorite('pet-1'),
      })
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: petKeys.favorites(),
      })
    })

    wrapper.unmount()
    queryClient.clear()
  })
})
