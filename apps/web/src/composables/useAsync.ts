import { ref } from 'vue'
import type { Ref } from 'vue'

/**
 * 把「加载 / 错误 / 数据 / 重试」这套重复逻辑收进一个组合式函数。
 * 页面里只需要关心「请求什么」和「怎么渲染」。
 *
 * 竞态保护：只认最后一次 run。快速切换筛选条件时，先发出的请求可能后返回，
 * 如果不做处理，旧数据会覆盖新数据。每次 run 自增一个 runId，回来时比对，
 * 不是最新那次就丢弃（data / error / loading 都不碰）。
 */
export function useAsync<T>(task: () => Promise<T>) {
  const data = ref(null) as Ref<T | null>
  const loading = ref(false)
  const error = ref('')

  let latestRun = 0

  async function run(): Promise<T | null> {
    const runId = ++latestRun
    loading.value = true
    error.value = ''

    try {
      const result = await task()
      if (runId !== latestRun) return null
      data.value = result
      return result
    } catch (e) {
      if (runId !== latestRun) return null
      error.value = (e as Error).message
      return null
    } finally {
      // 只有最新的那次结束才关 loading，避免旧请求提前把骨架屏关掉
      if (runId === latestRun) loading.value = false
    }
  }

  return { data, loading, error, run }
}
