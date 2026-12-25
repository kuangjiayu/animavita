import type { App } from 'vue'
import { defineComponent, h, nextTick, reactive, ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useCreatePetMutation, usePetsQuery } from './usePets'
import { petKeys } from '../api/pet.queries'
import type {
  CreatePetInput,
  Pet,
  PetFilters,
} from '../types/pet.types'

const api = vi.hoisted(() => ({
  fetchPets: vi.fn(),
  fetchFavoritePets: vi.fn(),
  createPet: vi.fn(),
}))

vi.mock('../api/pet.api', () => api)

function pet(name: string): Pet {
  return {
    id: name.toLowerCase(),
    name,
    breed: 'Border Collie',
    type: 'dog',
    size: 'medium',
    maturity: 'young',
    photos: [],
    status: 'available',
  }
}

function queryPlugin(queryClient: QueryClient) {
  return {
    install(app: App) {
      app.use(VueQueryPlugin, { queryClient })
    },
  }
}

describe('usePetsQuery', () => {
  beforeEach(() => {
    api.fetchPets.mockReset()
    api.fetchFavoritePets.mockReset()
    api.createPet.mockReset()
  })

  it('旧筛选的请求后返回时，不会覆盖新筛选的结果', async () => {
    const resolvers = new Map<string, (pets: Pet[]) => void>()
    api.fetchPets.mockImplementation(
      (_role: string, filters: PetFilters) =>
        new Promise<Pet[]>((resolve) => {
          resolvers.set(filters.type || 'all', resolve)
        }),
    )

    const filters = reactive<PetFilters>({
      type: '',
      gender: '',
      size: '',
      maturity: '',
    })
    const role = ref('adopter')
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, staleTime: 0, gcTime: Infinity },
      },
    })

    const wrapper = mount(
      defineComponent({
        setup() {
          const { data } = usePetsQuery(role, filters)
          return () =>
            h(
              'div',
              data.value?.map((item) => item.name).join(',') ?? 'loading',
            )
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await vi.waitFor(() => expect(resolvers.has('all')).toBe(true))

    filters.type = 'dog'
    await nextTick()
    await vi.waitFor(() => expect(resolvers.has('dog')).toBe(true))

    resolvers.get('dog')!([pet('Luna')])
    await flushPromises()
    await nextTick()
    expect(wrapper.text()).toBe('Luna')

    // 更早的空筛选请求此时才返回，界面必须仍然显示最新的 dog 筛选结果
    resolvers.get('all')!([pet('Stale')])
    await flushPromises()
    await nextTick()
    expect(wrapper.text()).toBe('Luna')

    wrapper.unmount()
    queryClient.clear()
  })

  it('创建宠物后让列表缓存失效', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    })
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const input: CreatePetInput = {
      name: 'Luna',
      breed: 'Border Collie',
      type: 'dog',
      gender: 'female',
      maturity: 'young',
      size: 'medium',
      observations: '',
      photos: ['/uploads/luna.png'],
    }
    api.createPet.mockResolvedValueOnce(undefined)

    const wrapper = mount(
      defineComponent({
        setup() {
          const { mutateAsync } = useCreatePetMutation()
          return () =>
            h(
              'button',
              {
                onClick: () => {
                  void mutateAsync(input).catch(() => undefined)
                },
              },
              'create',
            )
        },
      }),
      { global: { plugins: [queryPlugin(queryClient)] } },
    )

    await wrapper.find('button').trigger('click')

    await vi.waitFor(() =>
      expect(api.createPet).toHaveBeenCalledWith(input),
    )
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: petKeys.lists(),
      }),
    )

    invalidate.mockRestore()
    wrapper.unmount()
    queryClient.clear()
  })
})
