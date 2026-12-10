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

  it('并发 run 只保留最后一次的结果（旧响应晚回来也不覆盖）', async () => {
    let releaseFirst!: (value: number) => void
    const first = new Promise<number>((resolve) => {
      releaseFirst = resolve
    })
    let call = 0

    const { data, run } = useAsync(async () => {
      call += 1
      return call === 1 ? first : 2
    })

    const firstRun = run()
    const secondRun = run()
    await secondRun

    releaseFirst(1)
    await firstRun

    expect(data.value).toBe(2)
  })

  it('旧请求失败时不覆盖新数据和新错误态', async () => {
    let rejectFirst!: (error: Error) => void
    const first = new Promise<number>((_, reject) => {
      rejectFirst = reject
    })
    let call = 0

    const { data, error, run } = useAsync(async () => {
      call += 1
      return call === 1 ? first : 2
    })

    const firstRun = run()
    const secondRun = run()
    await secondRun

    rejectFirst(new Error('stale failure'))
    await firstRun

    expect(data.value).toBe(2)
    expect(error.value).toBe('')
  })
})
