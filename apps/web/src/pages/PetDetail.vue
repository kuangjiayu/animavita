<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuth } from '../stores/auth'
import { request } from '../api'
import AppHeader from '../components/AppHeader.vue'
import type { PetDetail } from '../types'
import { breedLabel, label } from '../utils/labels'


const route = useRoute()
const router = useRouter()
const auth = useAuth()

const pet = ref<PetDetail | null>(null)
const loading = ref(true)
const error = ref('')

// 前端判断"是不是我的宠物"：接口返回的 ownerId 与 JWT 里的 sub 比对
const isOwner = computed(() => !!pet.value && pet.value.ownerId === auth.userId)

async function load() {
  loading.value = true
  error.value = ''
  try {
    pet.value = await request<PetDetail>(`/pets/${route.params.id}`)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

const applied = ref(false)
const favorited = ref(false)
const favoriting = ref(false)

async function loadFavorite() {
  if (!pet.value || isOwner.value) return

  try {
    const data = await request<{ favorited: boolean }>(`/pets/${pet.value.id}/favorite`)
    favorited.value = data.favorited
  } catch {
    // 未登录等情况静默处理，不影响详情展示
  }
}

async function toggleFavorite() {
  if (!pet.value || favoriting.value) return

  const target = !favorited.value
  favorited.value = target
  favoriting.value = true

  try {
    await request(`/pets/${pet.value.id}/favorite`, {
      method: target ? 'PUT' : 'DELETE',
    })
    ElMessage.success(target ? '已加入收藏' : '已取消收藏')
  } catch (e) {
    favorited.value = !target
    ElMessage.error((e as Error).message)
  } finally {
    favoriting.value = false
  }
}

const openingChat = ref(false)

/** 立即沟通：先拿到（或创建）与发布人的会话，再进入聊天室 */
async function startChat() {
  if (!pet.value || openingChat.value) return

  openingChat.value = true
  try {
    const { id } = await request<{ id: string }>('/chat/conversations', {
      method: 'POST',
      body: JSON.stringify({ petId: pet.value.id }),
    })
    router.push(`/chat/${id}`)
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    openingChat.value = false
  }
}

async function apply() {
  if (!pet.value) return
  try {
    await request(`/pets/${pet.value.id}/request`, { method: 'POST' })
    applied.value = true
    ElMessage.success('申请已发送')
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

onMounted(async () => {
  await load()
  await loadFavorite()
})
</script>

<template>
  <AppHeader />
  <div class="page">
    <el-button text class="back" @click="router.push('/pets')">‹ 返回列表</el-button>

    <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" class="mt" />

    <el-skeleton v-else-if="loading" :rows="6" animated class="mt" />

    <el-card v-else-if="pet" class="detail">
      <div class="layout">
        <el-image v-if="pet.photos[0]" :src="pet.photos[0]" fit="cover" class="cover">
          <template #error>
            <div class="cover-fallback">
              <span class="fallback-icon">🐾</span>
              <span>暂无图片</span>
            </div>
          </template>
        </el-image>
        <div v-else class="cover-fallback">
          <span class="fallback-icon">🐾</span>
          <span>暂无图片</span>
        </div>

        <div class="info">
          <div class="title-row">
            <h2 class="name">{{ pet.name }}</h2>
            <el-tag effect="dark" round>{{ label(pet.type) }}</el-tag>
            <el-tag type="success" effect="plain" round>{{ label(pet.gender) }}</el-tag>

            <!-- 送养人放右侧，一眼看到「这是谁发布的」 -->
            <div class="owner-row">
              <span class="owner-avatar">{{ (pet.ownerName || '匿')[0] }}</span>
              <span class="owner-name">{{ pet.ownerName || '匿名送养人' }}</span>
              <span class="owner-tip">发布人</span>
            </div>
          </div>

          <el-descriptions :column="2" class="desc">
            <el-descriptions-item label="品种">{{ breedLabel(pet.breed) }}</el-descriptions-item>
            <el-descriptions-item label="物种">{{ label(pet.type) }}</el-descriptions-item>
            <el-descriptions-item label="性别">{{ label(pet.gender) }}</el-descriptions-item>
            <el-descriptions-item label="年龄段">{{ label(pet.maturity) }}</el-descriptions-item>
            <el-descriptions-item label="体型">{{ label(pet.size) }}</el-descriptions-item>
          </el-descriptions>

          <!-- 备注可能很长，单独一块，允许换行 -->
          <section class="notes">
            <h4 class="notes-title">备注</h4>
            <p class="notes-body">{{ pet.observations || '暂无更多说明' }}</p>
          </section>

          <div class="actions">
            <el-button
              v-if="!isOwner && pet.status === 'available'"
              type="primary"
              size="large"
              :disabled="applied"
              @click="apply"
            >
              {{ applied ? '已申请' : '申请领养' }}
            </el-button>
            <el-button
              v-if="!isOwner"
              type="success"
              size="large"
              :loading="openingChat"
              @click="startChat"
            >
              立即沟通
            </el-button>
            <el-button
              v-if="!isOwner"
              size="large"
              :loading="favoriting"
              @click="toggleFavorite"
            >
              {{ favorited ? '❤ 已收藏' : '♡ 收藏' }}
            </el-button>
            <span v-else-if="isOwner" class="own-tip">这是你发布的宠物</span>
            <span v-else class="own-tip">
              {{ pet.status === 'adopted' ? '这只宠物已被领养' : '这只宠物已下架' }}
            </span>
            <el-button size="large" @click="router.push('/pets')">返回列表</el-button>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.page {
  max-width: 1040px;
  margin: 0 auto;
  padding: 20px 24px 48px;
}
.back {
  color: var(--color-muted-foreground, #475569);
}
.mt {
  margin-top: 16px;
}
.detail {
  margin-top: 8px;
}
.layout {
  display: flex;
  gap: 24px;
}
.cover {
  width: 320px;
  height: 240px;
  border-radius: var(--radius-card, 14px);
  flex: none;
  background: var(--color-muted, #f1f0f0);
}
.info {
  flex: 1;
  min-width: 0;
}
.title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}
.name {
  margin: 0;
  font-size: 26px;
  color: var(--color-foreground, #9a3412);
}
.desc {
  margin-bottom: 22px;
}
.actions {
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.own-tip {
  color: var(--color-muted-foreground, #475569);
  font-size: 14px;
}

@media (max-width: 720px) {
  .layout {
    flex-direction: column;
  }
  .cover {
    width: 100%;
  }
}
.owner-tip {
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.notes {
  margin: 18px 0 24px;
  padding: 14px 16px;
  border-radius: 12px;
  background: #fffdf8;
  border: 1px solid var(--color-border, #fed7aa);
  text-align: left;
}
.notes-title {
  margin: 0 0 8px;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
  font-weight: 500;
  text-align: left;
}
.notes-body {
  text-align: left;
}
.notes-body {
  margin: 0;
  font-size: 14px;
  line-height: 1.8;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--color-foreground, #7c2d12);
}
.cover-fallback {
  width: 320px;
  height: 240px;
  border-radius: var(--radius-card, 14px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: #f6efe7;
  color: #a8a29e;
  font-size: 13px;
  flex: none;
}
.fallback-icon {
  font-size: 32px;
  opacity: 0.7;
}
</style>
