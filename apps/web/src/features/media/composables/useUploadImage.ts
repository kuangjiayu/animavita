import { useMutation } from '@tanstack/vue-query'
import { uploadImage } from '../api/media.api'

export function useUploadImageMutation() {
  return useMutation({
    mutationFn: (file: File) => uploadImage(file),
  })
}
