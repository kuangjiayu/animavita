<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuth } from '../stores/auth'
import { request } from '../api'
import AppHeader from '../components/AppHeader.vue'
import { breedLabel, label } from '../utils/labels'
import {
  useApplyAdoptionMutation,
  useFavoriteMutation,
  usePetDetailQuery,
  usePetFavoriteQuery,
} from '../features/pets/composables/usePetDetail'
import type {
  AdoptionQuestionnaire,
} from '../features/pets/types/pet.types'
import type { FollowUp } from '../types/follow-up'

const route = useRoute()
const router = useRouter()
const auth = useAuth()

const petId = computed(() => String(route.params.id))

const { data: pet, isLoading, error } = usePetDetailQuery(petId)
const errorMessage = computed(() =>
  error.value instanceof Error ? error.value.message : '',
)

// 前端判断“是不是我的宠物”：接口返回的 ownerId 与 JWT 里的 sub 比对
const isOwner = computed(() => !!pet.value && pet.value.ownerId === auth.userId)

const canFavorite = computed(
  () => !!auth.role && !!pet.value && !isOwner.value && auth.role !== 'admin',
)
const { data: favoriteState } = usePetFavoriteQuery(petId, canFavorite)
const favorited = computed(() => favoriteState.value?.favorited ?? false)

const {
  mutateAsync: toggleFavoriteMutation,
  isPending: favoriting,
} = useFavoriteMutation()

async function toggleFavorite() {
  if (!pet.value || favoriting.value) return

  const target = !favorited.value
  try {
    await toggleFavoriteMutation({ petId: pet.value.id, favorited: target })
    ElMessage.success(target ? '已加入收藏' : '已取消收藏')
  } catch (e) {
    ElMessage.error((e as Error).message)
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

const applyOpen = ref(false)
const applied = ref(false)

const emptyQuestionnaire = (): AdoptionQuestionnaire => ({
  housing: 'own',
  hasExperience: false,
  dailyHours: 4,
  familyAgreed: true,
  note: '',
})
const questionnaire = ref<AdoptionQuestionnaire>(emptyQuestionnaire())

const {
  mutateAsync: submitApplication,
  isPending: submittingApply,
} = useApplyAdoptionMutation()

/** 申请领养：先填问卷，送养人看到这些信息才能判断 */
function apply() {
  applyOpen.value = true
}

async function submitApply() {
  if (!pet.value || submittingApply.value) return

  try {
    await submitApplication({
      petId: pet.value.id,
      questionnaire: questionnaire.value,
    })
    applied.value = true
    applyOpen.value = false
    ElMessage.success('申请已发送，可以再和送养人聊聊')
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

const followUps = ref<FollowUp[]>([])

/** 送养人视角：看这只宠物领养后的回访记录（成长记录） */
async function loadFollowUps(id: string) {
  try {
    followUps.value = await request<FollowUp[]>(`/pets/${id}/follow-ups`)
  } catch {
    // 未领养或无权查看时忽略
  }
}

watch(petId, () => {
  applied.value = false
  applyOpen.value = false
  questionnaire.value = emptyQuestionnaire()
  followUps.value = []
})

watch(
  [pet, isOwner],
  ([currentPet, owner]) => {
    if (!currentPet || !owner) {
      followUps.value = []
      return
    }
    loadFollowUps(currentPet.id)
  },
  { immediate: true },
)
</script>

<template>
  <AppHeader />
  <div class="page">
    <el-button text class="back" @click="router.push('/pets')">‹ 返回列表</el-button>

    <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon :closable="false" class="mt" />

    <el-skeleton v-else-if="isLoading" :rows="6" animated class="mt" />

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

          <!-- 送养人看领养后的回访记录 -->
          <section v-if="isOwner" class="followups">
            <h4 class="notes-title">成长记录（领养后回访）</h4>
            <p v-if="followUps.length === 0" class="notes-body">
              领养成功后，领养人会在第 7 / 30 / 90 天提交近况
            </p>
            <ul v-else class="fu-list">
              <li v-for="item in followUps" :key="item.id" class="fu-item">
                <div class="fu-head">
                  <span class="fu-date">{{ new Date(item.dueAt).toLocaleDateString() }}</span>
                  <el-tag
                    size="small"
                    :type="item.status === 'done' ? 'success' : item.status === 'missed' ? 'danger' : 'info'"
                    round
                  >
                    {{ item.status === 'done' ? '已提交' : item.status === 'missed' ? '已错过' : item.status === 'open' ? '今天可提交' : '等待中' }}
                  </el-tag>
                </div>
                <p v-if="item.note" class="fu-note">{{ item.note }}</p>
                <div v-if="item.photos.length > 0" class="fu-photos">
                  <el-image
                    v-for="photo in item.photos"
                    :key="photo"
                    :src="photo"
                    fit="cover"
                    class="fu-photo"
                    :preview-src-list="item.photos"
                  />
                </div>
              </li>
            </ul>
          </section>

          <div class="actions">
            <el-button
              v-if="!isOwner && pet.status === 'available' && auth.role !== 'admin'"
              type="primary"
              size="large"
              :disabled="applied"
              @click="apply"
            >
              {{ applied ? '已申请' : '申请领养' }}
            </el-button>
            <el-button
              v-if="!isOwner && auth.role !== 'admin'"
              type="success"
              size="large"
              :loading="openingChat"
              @click="startChat"
            >
              立即沟通
            </el-button>
            <el-button
              v-if="!isOwner && auth.role !== 'admin'"
              size="large"
              :loading="favoriting"
              @click="toggleFavorite"
            >
              {{ favorited ? '❤ 已收藏' : '♡ 收藏' }}
            </el-button>
            <span v-else-if="auth.role === 'admin'" class="own-tip">管理员视图：仅可查看</span>
            <span v-else-if="isOwner" class="own-tip">这是你发布的宠物</span>
            <span v-else class="own-tip">
              {{ pet.status === 'adopted' ? '这只宠物已被领养' : '这只宠物已下架' }}
            </span>
            <el-button size="large" @click="router.push('/pets')">返回列表</el-button>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 申请领养：填问卷，送养人据此判断 -->
    <el-dialog v-model="applyOpen" title="申请领养" width="480px">
      <el-form label-position="top">
        <el-form-item label="住房情况">
          <el-radio-group v-model="questionnaire.housing">
            <el-radio-button value="own">自有住房</el-radio-button>
            <el-radio-button value="rent">租房</el-radio-button>
            <el-radio-button value="family">与家人同住</el-radio-button>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="每天能陪伴多久（小时）">
          <el-input-number v-model="questionnaire.dailyHours" :min="0" :max="24" />
        </el-form-item>

        <el-form-item label="养宠经验">
          <el-switch v-model="questionnaire.hasExperience" active-text="养过" inactive-text="没养过" />
        </el-form-item>

        <el-form-item label="家人是否同意">
          <el-switch v-model="questionnaire.familyAgreed" active-text="同意" inactive-text="未沟通" />
        </el-form-item>

        <el-form-item label="补充说明">
          <el-input
            v-model="questionnaire.note"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="比如住房是否允许养宠物、平时的作息等"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="applyOpen = false">取消</el-button>
        <el-button type="primary" :loading="submittingApply" @click="submitApply">
          提交申请
        </el-button>
      </template>
    </el-dialog>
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
.owner-row {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
}
.owner-avatar {
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #fdba74;
  color: #7c2d12;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
}
.owner-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-foreground, #7c2d12);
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
.followups {
  margin: 18px 0 24px;
  padding: 14px 16px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid var(--color-border, #fed7aa);
  text-align: left;
}
.fu-list {
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
}
.fu-item + .fu-item {
  margin-top: 12px;
  border-top: 1px dashed rgba(254, 215, 170, 0.8);
  padding-top: 12px;
}
.fu-head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.fu-date {
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
.fu-note {
  margin: 8px 0 0;
  font-size: 14px;
  line-height: 1.7;
  white-space: pre-wrap;
}
.fu-photos {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.fu-photo {
  width: 72px;
  height: 72px;
  border-radius: 8px;
}
</style>
