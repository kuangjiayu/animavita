<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import AppHeader from '../components/AppHeader.vue'
import {
  useMyFollowUpsQuery,
  useSubmitFollowUpMutation,
} from '../features/follow-ups/composables/useFollowUps'
import type { FollowUp } from '../features/follow-ups/types/follow-up.types'
import { useUploadImageMutation } from '../features/media/composables/useUploadImage'
import { validateImageFile } from '../features/media/api/media.api'

const router = useRouter()

const { data, isLoading, error } = useMyFollowUpsQuery()
const errorMessage = computed(() =>
  error.value instanceof Error ? error.value.message : '',
)

const pending = computed(() =>
  (data.value ?? []).filter((item) => item.status !== 'done'),
)
const done = computed(() => (data.value ?? []).filter((item) => item.status === 'done'))

const dialogOpen = ref(false)
const active = ref<FollowUp | null>(null)
const note = ref('')
const photos = ref<string[]>([])
const { mutateAsync: uploadImageMutation, isPending: uploading } =
  useUploadImageMutation()
const { mutateAsync: submitFollowUpMutation, isPending: submitting } =
  useSubmitFollowUpMutation()

function openSubmit(item: FollowUp) {
  active.value = item
  note.value = ''
  photos.value = []
  dialogOpen.value = true
}

async function uploadPhoto(file: File) {
  try {
    const { url } = await uploadImageMutation(file)
    photos.value.push(url)
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

function pickPhoto(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''

  if (!file) return

  const error = validateImageFile(file)
  if (error) {
    ElMessage.error(error)
    return
  }

  void uploadPhoto(file)
}

function removePhoto(index: number) {
  photos.value.splice(index, 1)
}

async function submit() {
  if (!active.value || submitting.value) return

  if (!note.value.trim() && photos.value.length === 0) {
    ElMessage.error('写点什么，或至少传一张照片')
    return
  }

  try {
    await submitFollowUpMutation({
      id: active.value.id,
      note: note.value,
      photos: photos.value,
    })
    ElMessage.success('已提交，谢谢你的分享')
    dialogOpen.value = false
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString()
}

/** 回访窗口只开 24 小时：未到期 / 今天可提交 / 已错过 */
function windowHint(item: FollowUp) {
  if (item.status === 'open') return '今天 24 点前提交'

  const diff = Math.ceil((new Date(item.dueAt).getTime() - Date.now()) / 86400000)

  if (item.status === 'missed') return `已错过 ${Math.abs(diff)} 天`

  return diff > 0 ? `还有 ${diff} 天` : '即将开放'
}

</script>

<template>
  <AppHeader />
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="title">领养回访</h2>
        <p class="sub">领养后第 7 / 30 / 90 天会提醒你，传一张近照让送养人安心</p>
      </div>
      <el-button text @click="router.push('/pets')">‹ 返回宠物</el-button>
    </div>

    <el-alert
      v-if="errorMessage"
      :title="errorMessage"
      type="error"
      show-icon
      :closable="false"
      class="mt"
    />
    <el-skeleton v-else-if="isLoading" :rows="4" animated class="mt" />

    <template v-else>
      <el-empty v-if="pending.length === 0 && done.length === 0" description="领养成功后这里会出现回访任务" class="mt" />

      <section v-if="pending.length > 0" class="block">
        <h3 class="block-title">待完成</h3>
        <ul class="list">
          <li v-for="item in pending" :key="item.id" class="row">
            <div class="row-main">
              <span class="pet">{{ item.petName || '宠物' }}</span>
              <el-tag
                size="small"
                class="state"
                :type="
                  item.status === 'open'
                    ? 'warning'
                    : item.status === 'missed'
                      ? 'danger'
                      : 'info'
                "
                round
              >
                {{
                  item.status === 'open'
                    ? '今天可提交'
                    : item.status === 'missed'
                      ? '已错过'
                      : '未到期'
                }}
              </el-tag>
              <span class="due" :class="{ overdue: item.status === 'missed' }">
                {{ formatDate(item.dueAt) }} · {{ windowHint(item) }}
              </span>
            </div>
            <el-button
              type="primary"
              size="small"
              :disabled="item.status !== 'open'"
              @click="openSubmit(item)"
            >
              {{ item.status === 'open' ? '填写近况' : item.status === 'missed' ? '已截止' : '未开始' }}
            </el-button>
          </li>
        </ul>
      </section>

      <section v-if="done.length > 0" class="block">
        <h3 class="block-title">已完成</h3>
        <ul class="list">
          <li v-for="item in done" :key="item.id" class="row done">
            <div class="row-main">
              <span class="pet">{{ item.petName || '宠物' }}</span>
              <span class="due">{{ formatDate(item.dueAt) }} 提交</span>
              <p v-if="item.note" class="note">{{ item.note }}</p>
              <div v-if="item.photos.length > 0" class="photos">
                <el-image
                  v-for="photo in item.photos"
                  :key="photo"
                  :src="photo"
                  fit="cover"
                  class="photo"
                  :preview-src-list="item.photos"
                />
              </div>
            </div>
          </li>
        </ul>
      </section>
    </template>

    <el-dialog v-model="dialogOpen" title="填写回访近况" width="460px">
      <el-input
        v-model="note"
        type="textarea"
        :rows="4"
        maxlength="500"
        show-word-limit
        placeholder="它最近怎么样？吃喝、睡眠、你们一起做的事…"
      />

      <div class="photo-row">
        <div v-for="(photo, index) in photos" :key="photo" class="thumb">
          <img :src="photo" alt="回访照片" />
          <button type="button" class="remove" @click="removePhoto(index)">×</button>
        </div>

        <label class="add">
          <input
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            :disabled="uploading"
            hidden
            @change="pickPhoto"
          />
          <span>{{ uploading ? '上传中…' : '+ 添加照片' }}</span>
        </label>
      </div>

      <template #footer>
        <el-button @click="dialogOpen = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.page {
  max-width: 760px;
  margin: 0 auto;
  padding: 24px 24px 48px;
}
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.title {
  margin: 0;
  font-size: 24px;
  color: var(--color-foreground, #9a3412);
}
.sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
.mt {
  margin-top: 18px;
}
.block {
  margin-top: 24px;
}
.block-title {
  margin: 0 0 10px;
  font-size: 14px;
  color: var(--color-foreground, #7c2d12);
}
.list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid var(--color-border, #fed7aa);
  border-radius: 12px;
  background: #fff;
}
.row + .row {
  margin-top: 10px;
}
.row.done {
  background: #fffdf8;
}
.row-main {
  flex: 1;
  min-width: 0;
}
.pet {
  font-weight: 600;
  color: var(--color-foreground, #7c2d12);
}
.due {
  margin-left: 10px;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.due.overdue {
  color: #dc2626;
}
.note {
  margin: 8px 0 0;
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
}
.photos {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.photo {
  width: 72px;
  height: 72px;
  border-radius: 8px;
}
.photo-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
}
.thumb {
  position: relative;
  width: 72px;
  height: 72px;
}
.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px;
}
.remove {
  position: absolute;
  top: -6px;
  right: -6px;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 50%;
  background: #ef4444;
  color: #fff;
  line-height: 1;
  cursor: pointer;
}
.add {
  width: 72px;
  height: 72px;
  border: 1px dashed var(--color-border, #fed7aa);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: var(--color-muted-foreground, #475569);
  cursor: pointer;
  text-align: center;
}
.state {
  margin-left: 8px;
}
</style>
