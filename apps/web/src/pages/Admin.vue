<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { request } from '../api'
import AppHeader from '../components/AppHeader.vue'

type Report = {
  id: string
  targetType: 'post' | 'comment'
  targetId: string
  reason: string
  detail: string
  reporterId: string
  status: string
  createdAt: string
  targetPreview: string
  targetExists: boolean
}

const router = useRouter()
const reports = ref<Report[]>([])
const loading = ref(true)
const error = ref('')
const busyId = ref('')

const reasonText: Record<string, string> = {
  spam: '广告引流',
  abuse: '辱骂攻击',
  illegal: '违法违规',
  other: '其他问题',
}

async function load() {
  loading.value = true
  error.value = ''

  try {
    reports.value = await request<Report[]>('/reports')
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

/** action=remove 删除被举报内容；action=dismiss 判定不违规 */
async function handle(report: Report, action: 'remove' | 'dismiss') {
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
    await request(`/reports/${report.id}/handle`, {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    })
    ElMessage.success(action === 'remove' ? '内容已删除' : '已标记处理')
    await load()
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    busyId.value = ''
  }
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleString()
}

onMounted(load)
</script>

<template>
  <AppHeader />
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="title">举报处理</h2>
        <p class="sub">共 {{ reports.length }} 条待处理 · 仅管理员可见</p>
      </div>
      <el-button text @click="load">↻ 刷新</el-button>
    </div>

    <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" class="mt" />
    <el-skeleton v-else-if="loading" :rows="5" animated class="mt" />
    <el-empty v-else-if="reports.length === 0" description="没有待处理的举报" class="mt" />

    <ul v-else class="list">
      <li v-for="report in reports" :key="report.id" class="row">
        <div class="row-main">
          <div class="row-top">
            <el-tag size="small" :type="report.targetType === 'post' ? 'primary' : 'info'" round>
              {{ report.targetType === 'post' ? '帖子' : '评论' }}
            </el-tag>
            <el-tag size="small" type="danger" effect="plain" round>
              {{ reasonText[report.reason] ?? report.reason }}
            </el-tag>
            <span class="time">{{ formatTime(report.createdAt) }}</span>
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
          <el-button
            text
            size="small"
            :disabled="busyId === report.id"
            @click="handle(report, 'dismiss')"
          >
            忽略
          </el-button>
          <el-button
            text
            type="danger"
            size="small"
            :disabled="busyId === report.id || !report.targetExists"
            @click="handle(report, 'remove')"
          >
            删除内容
          </el-button>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.page {
  max-width: 900px;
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
.list {
  list-style: none;
  margin: 18px 0 0;
  padding: 0;
}
.row {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding: 14px 16px;
  border: 1px solid var(--color-border, #fed7aa);
  border-radius: 12px;
  background: #fff;
}
.row + .row {
  margin-top: 10px;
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
.time {
  margin-left: auto;
  font-size: 12px;
  color: #9ca3af;
}
.preview {
  margin: 10px 0 0;
  font-size: 14px;
  line-height: 1.7;
  color: var(--color-foreground, #7c2d12);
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
