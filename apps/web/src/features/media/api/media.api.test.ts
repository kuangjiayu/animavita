import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_IMAGE_BYTES,
  uploadImage,
  validateImageFile,
} from './media.api'

const api = vi.hoisted(() => ({
  upload: vi.fn(),
  assetUrl: vi.fn((path: string) => 'http://localhost' + path),
}))

vi.mock('../../../api', () => api)

describe('media.api', () => {
  beforeEach(() => {
    api.upload.mockReset()
  })

  it.each(['image/jpeg', 'image/png', 'image/gif', 'image/webp'])(
    '接受允许的图片类型 %s',
    (type) => {
      expect(validateImageFile({ type, size: MAX_IMAGE_BYTES })).toBeNull()
    },
  )

  it('拒绝服务端不支持的图片类型和超过 5MB 的文件', () => {
    expect(validateImageFile({ type: 'image/svg+xml', size: 10 })).toBe(
      '只支持 jpg / png / gif / webp',
    )
    expect(
      validateImageFile({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 }),
    ).toBe('图片不能超过 5MB')
  })

  it('非法文件在发请求前直接被拒绝', async () => {
    const file = new File(['not an image'], 'a.svg', { type: 'image/svg+xml' })

    await expect(uploadImage(file)).rejects.toThrow(
      '只支持 jpg / png / gif / webp',
    )
    expect(api.upload).not.toHaveBeenCalled()
  })

  it('用统一 FormData 上传并把相对地址归一化为绝对地址', async () => {
    api.upload.mockResolvedValueOnce({ url: '/uploads/a.png' })
    const file = new File([new Uint8Array([1, 2, 3])], 'a.png', {
      type: 'image/png',
    })

    await expect(uploadImage(file)).resolves.toEqual({
      url: 'http://localhost/uploads/a.png',
    })

    expect(api.upload).toHaveBeenCalledTimes(1)
    const [path, form] = api.upload.mock.calls[0]
    expect(path).toBe('/uploads/image')
    expect(form).toBeInstanceOf(FormData)
    expect(form.get('file')).toBe(file)
  })

  it('上传失败时把错误抛给调用方显示', async () => {
    const file = new File(['image'], 'a.png', { type: 'image/png' })
    api.upload.mockRejectedValueOnce(new Error('上传服务不可用'))

    await expect(uploadImage(file)).rejects.toThrow('上传服务不可用')
  })
})
