import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import PetCard from './PetCard.vue'
import type { Pet } from '../types/pet.types'

const pet: Pet = {
  id: 'pet-1',
  name: 'Luna',
  breed: 'Border Collie',
  type: 'dog',
  size: 'medium',
  maturity: 'young',
  photos: ['https://example.com/luna.jpg'],
  status: 'available',
}

const mountCard = () =>
  mount(PetCard, {
    props: { pet },
    global: { plugins: [ElementPlus] },
  })

describe('PetCard', () => {
  it('渲染宠物的名称、品种与标签', () => {
    const wrapper = mountCard()

    expect(wrapper.text()).toContain('Luna')
    expect(wrapper.text()).toContain('Border Collie')
    expect(wrapper.text()).toContain('狗')
    expect(wrapper.text()).toContain('青年')
  })

  it('点击「查看详情」时把整只宠物抛给父组件', async () => {
    const wrapper = mountCard()

    await wrapper.find('button').trigger('click')

    const emitted = wrapper.emitted('open')
    expect(emitted).toHaveLength(1)
    expect(emitted?.[0]).toEqual([pet])
  })

  it('键盘回车与空格也能打开详情（可访问性）', async () => {
    const wrapper = mountCard()
    const card = wrapper.find('.pet-card')

    await card.trigger('keydown', { key: 'Enter' })
    await card.trigger('keydown', { key: ' ' })

    expect(wrapper.emitted('open')).toHaveLength(2)
  })

  it('卡片对读屏暴露 role 与 aria-label', () => {
    const wrapper = mountCard()
    const card = wrapper.find('.pet-card')

    expect(card.attributes('role')).toBe('button')
    expect(card.attributes('tabindex')).toBe('0')
    expect(card.attributes('aria-label')).toContain('Luna')
  })

  it('自己不跳路由（组件不依赖 router）', () => {
    const wrapper = mountCard()

    // 组件内部没有 useRouter，因此挂载不需要 router 插件也不会报错
    expect(wrapper.vm.$router).toBeUndefined()
  })
})
