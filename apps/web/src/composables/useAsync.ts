import { ref } from 'vue'
import type { Ref } from 'vue'

/**
 * 把「加载 / 错误 / 数据 / 重试」这套重复逻辑收进一个组合式函数。
 * 页面里只需要关心「请求什么」和「怎么渲染」。
 */
export function useAsync<T>(task: () => Promise<T>) {
  const data = ref(null) as Ref<T | null>
  const loading = ref(false)
  const error = ref('')

  async function run(): Promise<T | null> {
    loading.value = true
    error.value = ''

    try {
      data.value = await task()
      return data.value
    } catch (e) {
      error.value = (e as Error).message
      return null
    } finally {
      loading.value = false
    }
  }

  return { data, loading, error, run }
}
