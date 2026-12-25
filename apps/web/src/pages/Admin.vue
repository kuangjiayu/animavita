<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { assetUrl } from '../api'
import AppHeader from '../components/AppHeader.vue'
import {
  useAdminPetsQuery,
  useAdminPostsQuery,
  useDeleteAdminPostMutation,
  useRemoveAdminPetMutation,
} from '../features/admin/composables/useAdmin'
import type { AdminPet, AdminPost } from '../features/admin/types/admin.types'
import {
  useHandleReportMutation,
  useReportsQuery,
} from '../features/reports/composables/useReports'
import type { Report, ReportAction } from '../features/reports/types/report.types'

const router = useRouter()

const tab = ref<'reports' | 'pets' | 'posts'>('reports')
const keyword = ref('')
const appliedKeyword = ref('')
const busyId = ref('')

const reportsQuery = useReportsQuery({
  enabled: computed(() => tab.value === 'reports'),
  refetchInterval: 15_000,
  refetchOnWindowFocus: true,
})
const petsQuery = useAdminPetsQuery(
  appliedKeyword,
  computed(() => tab.value === 'pets'),
)
const postsQuery = useAdminPostsQuery(
  appliedKeyword,
  computed(() => tab.value === 'posts'),
)

const reports = computed(() => reportsQuery.data.value ?? [])
const pets = computed(() => petsQuery.data.value ?? [])
const posts = computed(() => postsQuery.data.value ?? [])

const loading = computed(() => {
  if (tab.value === 'reports') return reportsQuery.isLoading.value
  if (tab.value === 'pets') return petsQuery.isLoading.value
  return postsQuery.isLoading.value
})

const errorMessage = computed(() => {
  const error =
    tab.value === 'reports'
      ? reportsQuery.error.value
      : tab.value === 'pets'
        ? petsQuery.error.value
        : postsQuery.error.value

  return error instanceof Error ? error.message : ''
})

const reasonText: Record<string, string> = {
  spam: '广告引流',
  abuse: '辱骂攻击',
  illegal: '违法违规',
  other: '其他问题',
}

const petStatusText: Record<string, string> = {
  available: '待领养',
  adopted: '已领养',
  removed: '已下架',
}

/** 待处理排前面，处理过的记录继续留在列表里（不消失） */
const sortedReports = computed(() =>
  [...reports.value].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  }),
)

function reportResultText(report: Report) {
  if (report.status === 'pending') return '待处理'
  if (report.handledAction === 'remove') return '已删除内容'
  if (report.handledAction === 'dismiss') return '已忽略'
  return '已处理'
}

function reportResultType(report: Report): 'warning' | 'danger' | 'info' {
  if (report.status === 'pending') return 'warning'
  return report.handledAction === 'remove' ? 'danger' : 'info'
}

function applySearch() {
  appliedKeyword.value = keyword.value.trim()
}

function clearSearch() {
  keyword.value = ''
  appliedKeyword.value = ''
}

async function load() {
  try {
    if (tab.value === 'reports') await reportsQuery.refetch()
    if (tab.value === 'pets') await petsQuery.refetch()
    if (tab.value === 'posts') await postsQuery.refetch()
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

const { mutateAsync: handleReportMutation } = useHandleReportMutation()
const { mutateAsync: removePetMutation } = useRemoveAdminPetMutation()
const { mutateAsync: deletePostMutation } = useDeleteAdminPostMutation()

/** 举报处理：remove 删除被举报内容，dismiss 判定不违规 */
async function handleReport(report: Report, action: ReportAction) {
  if (busyId.value) return

  const label = action === 'remove' ? '删除该内容' : '标记为不违规'

  try {
    await ElMessageBox.confirm(`确定要${label}吗？`, '处理举报', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: action === 'remove' ? 'warning' : 'info',
    })
  } catch {
    return
  }

  busyId.value = report.id
  try {
    await handleReportMutation({ reportId: report.id, action })
    ElMessage.success(action === 'remove' ? '内容已删除' : '已标记处理')
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    busyId.value = ''
  }
}

/** 管理员下架宠物：走的是送养人同一个用例，只是允许非本人操作 */
async function removePet(pet: AdminPet) {
  try {
    await ElMessageBox.confirm(
      `下架「${pet.name}」后，它的待处理申请会以「宠物已下架」结束。确定下架吗？`,
      '下架宠物',
      { confirmButtonText: '下架', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }

  busyId.value = pet.id
  try {
    await removePetMutation(pet.id)
    ElMessage.success('已下架')
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    busyId.value = ''
  }
}

async function removePost(post: AdminPost) {
  try {
    await ElMessageBox.confirm(
      '删除后帖子及其评论、点赞都会一并清理，确定吗？',
      '删除帖子',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }

  busyId.value = post.id
  try {
    await deletePostMutation(post.id)
    ElMessage.success('已删除')
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    busyId.value = ''
  }
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString()
}

watch(tab, () => {
  keyword.value = ''
  appliedKeyword.value = ''
  busyId.value = ''
})
</script>

<template>
  <AppHeader />
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="title">内容管理</h2>
        <p class="sub">审核宠物信息与社区内容 · 仅管理员可见</p>
      </div>
      <el-button text @click="load">↻ 刷新</el-button>
    </div>

    <div class="toolbar">
      <el-radio-group v-model="tab">
        <el-radio-button value="reports">举报处理</el-radio-button>
        <el-radio-button value="pets">宠物管理</el-radio-button>
        <el-radio-button value="posts">帖子管理</el-radio-button>
      </el-radio-group>

      <el-input
        v-if="tab !== 'reports'"
        v-model="keyword"
        placeholder="搜索名称或内容"
        clearable
        class="search"
        @keyup.enter="applySearch"
        @clear="clearSearch"
      />
    </div>

    <el-alert
      v-if="errorMessage"
      :title="errorMessage"
      type="error"
      show-icon
      :closable="false"
      class="mt"
    />
    <el-skeleton v-if="loading" :rows="6" animated class="mt" />

    <!-- 举报处理 -->
    <template v-else-if="tab === 'reports'">
      <el-empty v-if="sortedReports.length === 0" description="还没有举报记录" />
      <ul v-else class="list">
        <li v-for="report in sortedReports" :key="report.id" class="row">
          <div class="row-main">
            <div class="row-top">
              <el-tag size="small" :type="report.targetType === 'post' ? 'primary' : 'info'" round>
                {{ report.targetType === 'post' ? '帖子' : '评论' }}
              </el-tag>
              <el-tag size="small" type="danger" effect="plain" round>
                {{ reasonText[report.reason] ?? report.reason }}
              </el-tag>
              <el-tag
                size="small"
                :type="reportResultType(report)"
                effect="plain"
                round
              >
                {{ reportResultText(report) }}
              </el-tag>
              <span class="time">
                {{ formatTime(report.createdAt) }}
                <template v-if="report.handledAt">
                  · 处理于 {{ formatTime(report.handledAt) }}
                </template>
              </span>
            </div>
            <p class="preview" :class="{ gone: !report.targetExists }">
              {{ report.targetPreview }}
            </p>
            <p v-if="report.detail" class="detail">举报说明：{{ report.detail }}</p>
          </div>
          <div class="row-actions">
            <el-button
              v-if="report.targetType === 'post' && report.targetExists"
              text
              size="small"
              @click="router.push(`/community/${report.targetId}`)"
            >
              查看
            </el-button>
            <template v-if="report.status === 'pending'">
              <el-button
                text
                size="small"
                :disabled="busyId === report.id"
                @click="handleReport(report, 'dismiss')"
              >
                忽略
              </el-button>
              <el-button
                text
                type="danger"
                size="small"
                :disabled="busyId === report.id || !report.targetExists"
                @click="handleReport(report, 'remove')"
              >
                删除内容
              </el-button>
            </template>
          </div>
        </li>
      </ul>
    </template>

    <!-- 宠物管理 -->
    <template v-else-if="tab === 'pets'">
      <el-empty v-if="pets.length === 0" description="没有匹配的宠物" />
      <ul v-else class="list">
        <li v-for="pet in pets" :key="pet.id" class="row">
          <img v-if="pet.photo" :src="assetUrl(pet.photo)" class="thumb" alt="" />
          <div v-else class="thumb thumb-empty">🐾</div>

          <div class="row-main">
            <div class="row-top">
              <span class="pet-name">{{ pet.name }}</span>
              <span class="pet-breed">{{ pet.breed }}</span>
              <el-tag
                size="small"
                round
                :type="pet.status === 'available' ? 'success' : 'info'"
              >
                {{ petStatusText[pet.status] ?? pet.status }}
              </el-tag>
              <span class="time">{{ formatTime(pet.createdAt) }}</span>
            </div>
            <p class="detail">送养人：{{ pet.ownerName }}</p>
          </div>

          <div class="row-actions">
            <el-button text size="small" @click="router.push(`/pets/${pet.id}`)">
              查看
            </el-button>
            <el-button
              text
              type="danger"
              size="small"
              :disabled="busyId === pet.id || pet.status !== 'available'"
              @click="removePet(pet)"
            >
              下架
            </el-button>
          </div>
        </li>
      </ul>
    </template>

    <!-- 帖子管理 -->
    <template v-else>
      <el-empty v-if="posts.length === 0" description="没有匹配的帖子" />
      <ul v-else class="list">
        <li v-for="post in posts" :key="post.id" class="row">
          <img v-if="post.image" :src="assetUrl(post.image)" class="thumb" alt="" />
          <div v-else class="thumb thumb-empty">文</div>

          <div class="row-main">
            <p class="preview">{{ post.content }}</p>
            <p class="detail">
              {{ post.authorName }} · ♡ {{ post.likeCount }} · 💬 {{ post.commentCount }} ·
              {{ formatTime(post.createdAt) }}
            </p>
          </div>

          <div class="row-actions">
            <el-button text size="small" @click="router.push(`/community/${post.id}`)">
              查看
            </el-button>
            <el-button
              text
              type="danger"
              size="small"
              :disabled="busyId === post.id"
              @click="removePost(post)"
            >
              删除
            </el-button>
          </div>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.page {
  max-width: 960px;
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
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 18px;
}
.search {
  max-width: 260px;
}
.mt {
  margin-top: 18px;
}
.list {
  list-style: none;
  margin: 16px 0 0;
  padding: 0;
}
.row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 16px;
  border: 1px solid var(--color-border, #fed7aa);
  border-radius: 12px;
  background: #fff;
}
.row + .row {
  margin-top: 10px;
}
.thumb {
  flex: none;
  width: 64px;
  height: 64px;
  border-radius: 10px;
  object-fit: cover;
  background: #fde7c8;
}
.thumb-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: #b45309;
}
.row-main {
  flex: 1;
  min-width: 0;
}
.row-top {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pet-name {
  font-weight: 600;
  font-size: 15px;
  color: var(--color-foreground, #7c2d12);
}
.pet-breed {
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
.time {
  margin-left: auto;
  font-size: 12px;
  color: #9ca3af;
}
.preview {
  margin: 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-foreground, #7c2d12);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.preview.gone {
  color: #9ca3af;
}
.detail {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.row-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}
.row-actions :deep(.el-button) {
  margin-left: 0;
}
</style>
