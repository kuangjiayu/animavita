import { describe, it, expect } from 'vitest'
import { useAsync } from './useAsync'

describe('useAsync', () => {
  it('把请求结果显示在 data 上，并结束 loading', async () => {
    const { data, loading, error, run } = useAsync(async () => [1, 2, 3])

    const result = await run()

    expect(result).toEqual([1, 2, 3])
    expect(data.value).toEqual([1, 2, 3])
    expect(loading.value).toBe(false)
    expect(error.value).toBe('')
  })

  it('失败时记录 message，data 保持 null，且 loading 会复位', async () => {
    const { data, loading, error, run } = useAsync<void>(async () => {
      throw new Error('Unauthorized')
    })

    await run()

    expect(data.value).toBeNull()
    expect(error.value).toBe('Unauthorized')
    expect(loading.value).toBe(false)
  })

  it('重新 run 会清掉上一次的错误', async () => {
    let shouldFail = true
    const { error, run } = useAsync(async () => {
      if (shouldFail) throw new Error('boom')
      return 'ok'
    })

    await run()
    expect(error.value).toBe('boom')

    shouldFail = false
    await run()
    expect(error.value).toBe('')
  })
})
