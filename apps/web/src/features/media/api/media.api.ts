import { assetUrl, upload } from '../../../api'
import type { UploadedImage } from '../types/media.types'
import {
  IMAGE_UPLOAD_MAX_BYTES,
  IMAGE_UPLOAD_MIME_TYPES,
} from '@animavita/types'

export const MAX_IMAGE_BYTES = IMAGE_UPLOAD_MAX_BYTES
export const ALLOWED_IMAGE_TYPES = IMAGE_UPLOAD_MIME_TYPES

type ImageFileLike = {
  type: string
  size: number
}

/** Shared client-side check; the server repeats it using the file signature. */
export function validateImageFile(file: ImageFileLike): string | null {
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return '只支持 jpg / png / gif / webp'
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return '图片不能超过 5MB'
  }

  return null
}

export async function uploadImage(file: File): Promise<UploadedImage> {
  const validationError = validateImageFile(file)

  if (validationError) throw new Error(validationError)

  const form = new FormData()
  form.append('file', file)

  const result = await upload<{ url: string }>('/uploads/image', form)
  return { url: assetUrl(result.url) }
}
