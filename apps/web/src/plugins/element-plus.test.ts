import { describe, expect, it } from 'vitest'
import { elementComponents } from './element-plus'

// 用 Vite 的 glob 直接读所有 .vue 的源码（避免依赖 node:fs 的类型）
const vueSources = import.meta.glob('../**/*.vue', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

/** <el-descriptions-item> → ElDescriptionsItem */
function toComponentName(tag: string) {
  return `El${tag
    .split('-')
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join('')}`
}

function usedElementTags() {
  const tags = new Set<string>()

  for (const source of Object.values(vueSources)) {
    for (const match of source.matchAll(/<el-([a-z-]+)/g)) {
      tags.add(match[1])
    }
  }

  return tags
}

describe('Element Plus 按需注册', () => {
  const names = elementComponents.map((component) => (component as { name?: string }).name)
  const registered = new Set(names)

  it('模板里用到的每个 el-* 都已注册', () => {
    const missing = [...usedElementTags()]
      .map(toComponentName)
      .filter((name) => !registered.has(name))

    expect(missing, `未注册：${missing.join(', ')}`).toEqual([])
  })

  it('注册列表没有重复组件', () => {
    expect(new Set(names).size).toBe(names.length)
  })
})
