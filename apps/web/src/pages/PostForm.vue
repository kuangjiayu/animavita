<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { UploadRequestOptions, UploadUserFile } from 'element-plus'
import AppHeader from '../components/AppHeader.vue'
import { useCreatePostMutation } from '../features/community/composables/useCommunity'
import { useUploadImageMutation } from '../features/media/composables/useUploadImage'
import { validateImageFile } from '../features/media/api/media.api'

const router = useRouter()
const content = ref('')
const fileList = ref<UploadUserFile[]>([])
const { mutateAsync: createPostMutation, isPending: submitting } =
  useCreatePostMutation()
const { mutateAsync: uploadImageMutation, isPending: uploading } =
  useUploadImageMutation()

const MAX_IMAGES = 9
const MAX_CONTENT = 2000

// 上传成功后按 uid 记下地址：不依赖 el-upload 内部的 file.response
const uploaded = ref<Record<number, string>>({})

const images = computed(() => Object.values(uploaded.value))

function onRemove(file: UploadUserFile) {
  if (file.uid === undefined) return
  delete uploaded.value[file.uid]
}

function beforeUpload(file: File) {
  if (fileList.value.length > MAX_IMAGES) {
    ElMessage.error(`最多 ${MAX_IMAGES} 张图片`)
    return false
  }

  const error = validateImageFile(file)
  if (error) {
    ElMessage.error(error)
    return false
  }

  return true
}

async function uploadOne(options: UploadRequestOptions) {
  try {
    const { url } = await uploadImageMutation(options.file)
    uploaded.value[options.file.uid] = url
    options.onSuccess?.({ url })
  } catch (e) {
    ElMessage.error((e as Error).message)
    options.onError?.(e as never)
  }
}

async function submit() {
  const text = content.value.trim()

  if (!text) {
    ElMessage.error('说点什么吧')
    return
  }

  if (text.length > MAX_CONTENT) {
    ElMessage.error(`内容不能超过 ${MAX_CONTENT} 字`)
    return
  }

  try {
    await createPostMutation({ content: text, images: images.value })
    ElMessage.success('发布成功')
    router.push('/community')
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}
</script>

<template>
  <AppHeader />
  <div class="page">
    <el-button text class="back" @click="router.push('/community')">‹ 返回社区</el-button>

    <el-card class="form-card">
      <h2 class="title">发帖</h2>

      <el-input
        v-model="content"
        type="textarea"
        :rows="6"
        :maxlength="MAX_CONTENT"
        show-word-limit
        placeholder="分享你的宠物故事、养宠经验，或者今天遇到的可爱瞬间…"
      />

      <div class="upload-block">
        <el-upload
          v-model:file-list="fileList"
          list-type="picture-card"
          :disabled="uploading"
          :limit="MAX_IMAGES"
          :before-upload="beforeUpload"
          :http-request="uploadOne"
          :on-remove="onRemove"
          accept="image/jpeg,image/png,image/gif,image/webp"
        >
          <span class="plus">+</span>
        </el-upload>

        <p class="hint">
          已选 {{ images.length }} / {{ MAX_IMAGES }} 张 · 单张 ≤ 5MB · jpg / png / gif / webp
        </p>
      </div>

      <div class="actions">
        <el-button type="primary" :loading="submitting" :disabled="uploading" @click="submit">
          发布
        </el-button>
        <el-button @click="router.push('/community')">取消</el-button>
        <span v-if="uploading" class="uploading">图片上传中…</span>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.page {
  max-width: 760px;
  margin: 0 auto;
  padding: 20px 24px 48px;
}
.back {
  color: var(--color-muted-foreground, #475569);
}
.form-card {
  margin-top: 6px;
}
.title {
  margin: 0 0 16px;
  font-size: 22px;
}
.upload-block {
  margin-top: 18px;
}
.plus {
  font-size: 24px;
  color: var(--color-primary, #f97316);
}
.hint {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 18px;
}
.uploading {
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
</style>
