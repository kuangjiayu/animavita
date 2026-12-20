import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPet, fetchPets } from './pet.api'
import type { CreatePetInput, PetFilters } from '../types/pet.types'

const api = vi.hoisted(() => ({
  request: vi.fn(),
}))

vi.mock('../../../api', () => api)

const filters: PetFilters = {
  type: 'dog',
  gender: 'male',
  size: 'medium',
  maturity: 'young',
}

describe('pet.api', () => {
  beforeEach(() => {
    api.request.mockReset()
  })

  it('管理员列表走 admin 接口', async () => {
    await fetchPets('admin', filters)

    expect(api.request).toHaveBeenCalledWith('/admin/pets?limit=100')
  })

  it('领养人列表带筛选条件走 nearMe', async () => {
    await fetchPets('adopter', filters)

    const [url] = api.request.mock.calls[0]
    const params = new URL(String(url), 'http://localhost').searchParams

    expect(String(url)).toContain('/pets/nearMe?')
    expect(params.get('radius')).toBe('500')
    expect(params.get('type')).toBe('dog')
    expect(params.get('gender')).toBe('male')
    expect(params.get('size')).toBe('medium')
    expect(params.get('maturity')).toBe('young')
  })

  it('送养人列表走自己的宠物接口', async () => {
    await fetchPets('owner', filters)

    expect(api.request).toHaveBeenCalledWith('/pets/my')
  })

  it('创建宠物提交 JSON body', async () => {
    const input: CreatePetInput = {
      name: 'Luna',
      breed: 'Border Collie',
      type: 'dog',
      gender: 'female',
      maturity: 'young',
      size: 'medium',
      observations: '',
      photos: [],
    }

    await createPet(input)

    expect(api.request).toHaveBeenCalledWith('/pets', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  })
})
