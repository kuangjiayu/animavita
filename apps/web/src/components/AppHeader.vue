<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '../stores/auth'
import { ElMessageBox } from 'element-plus'
import { request } from '../api'
import { useUnreadNotificationCountQuery } from '../features/notifications/composables/useNotifications'
import type { Conversation } from '../types/chat'

const router = useRouter()
const route = useRoute()
const auth = useAuth()

const { data: unreadNotificationData, refetch: refetchUnreadNotifications } =
  useUnreadNotificationCountQuery()
const unreadCount = computed(
  () => unreadNotificationData.value?.unreadCount ?? 0,
)

function refreshNotifications() {
  void refetchUnreadNotifications().catch(() => undefined)
}

const chatUnread = ref(0)
const pendingReports = ref(0)

/** 管理员「管理」入口的小红点：只查待处理举报数量 */
async function refreshPendingReports() {
  if (!auth.role) {
    try {
      await auth.loadRole()
    } catch {
      return
    }
  }

  if (auth.role !== 'admin') {
    pendingReports.value = 0
    return
  }

  try {
    const data = await request<{ count: number }>('/reports/pending-count')
    pendingReports.value = data.count
  } catch {
    // 未登录或网络失败时静默
  }
}

/** 管理页处理完举报后会广播数量，避免等下一次轮询 */
function onReportsUpdated(event: Event) {
  const detail = (event as CustomEvent<{ pending?: number }>).detail

  if (typeof detail?.pending === 'number') {
    pendingReports.value = detail.pending
    return
  }

  refreshPendingReports()
}

function onVisibilityChange() {
  if (document.visibilityState === 'visible') refreshPendingReports()
}

async function signOut() {
  try {
    await ElMessageBox.confirm('退出后需要重新登录，确定退出吗？', '确认退出', {
      confirmButtonText: '退出登录',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }

  // 必须等会话清空后再跳转：否则守卫会看到「仍已登录」把 /login 重定向回首页
  await auth.signOut()
  router.push('/login')
}

async function refreshChatUnread() {
  try {
    const list = await request<Conversation[]>('/chat/conversations')
    chatUnread.value = list.reduce((sum, item) => sum + item.unreadCount, 0)
  } catch {
    // 未登录或网络失败时静默
  }
}

// 通知未读数由 Query 在挂载时拉取；这里保留切路由和每分钟的主动刷新
let timer: number | undefined

onMounted(() => {
  refreshChatUnread()
  refreshPendingReports()
  window.addEventListener('reports-updated', onReportsUpdated)
  document.addEventListener('visibilitychange', onVisibilityChange)
  timer = window.setInterval(() => {
    refreshNotifications()
    refreshChatUnread()
    refreshPendingReports()
  }, 60000)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
  window.removeEventListener('reports-updated', onReportsUpdated)
  document.removeEventListener('visibilitychange', onVisibilityChange)
})

watch(
  () => route.fullPath,
  () => {
    refreshNotifications()
    refreshChatUnread()
    refreshPendingReports()
  },
)
</script>

<template>
  <header class="app-header">
    <div class="brand" @click="router.push('/pets')">
      <span class="paw">🐾</span>
      <span class="name">Animavita</span>
    </div>
    <div class="right">
      <!-- 管理员进去是只读的「全部宠物」，成员是「我的/附近」 -->
      <el-button text size="small" @click="router.push('/pets')">宠物</el-button>
      <el-button text size="small" @click="router.push('/community')">社区</el-button>
      <el-button
        v-if="auth.role !== 'admin'"
        text
        size="small"
        @click="router.push('/requests')"
      >
        我的申请
      </el-button>

      <span v-if="auth.role === 'admin'" class="admin-entry">
        <el-button text size="small" @click="router.push('/admin')">管理</el-button>
        <span
          v-if="pendingReports > 0"
          class="admin-dot"
          role="status"
          :title="`${pendingReports} 条待处理举报`"
          :aria-label="`${pendingReports} 条待处理举报`"
        />
      </span>
      <el-button
        v-if="auth.role === 'adopter'"
        text
        size="small"
        @click="router.push('/follow-ups')"
      >
        回访
      </el-button>

      <button
        v-if="auth.role !== 'admin'"
        type="button"
        class="bell"
        aria-label="聊天" @click="router.push('/chat')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 3c4.97 0 9 3.36 9 7.5S16.97 18 12 18c-.86 0-1.69-.1-2.46-.29L5 20l1.1-3.3C4.16 15.3 3 13.05 3 10.5 3 6.36 7.03 3 12 3z"
          />
        </svg>
        <span v-if="chatUnread > 0" class="badge">
          {{ chatUnread > 99 ? '99+' : chatUnread }}
        </span>
      </button>

      <button
        v-if="auth.role !== 'admin'"
        type="button"
        class="bell"
        aria-label="通知" @click="router.push('/notifications')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 1 0-14 0v5l-1.6 1.6a1 1 0 0 0 .7 1.7h15.8a1 1 0 0 0 .7-1.7L19 16z"
          />
        </svg>
        <span v-if="unreadCount > 0" class="badge">
          {{ unreadCount > 99 ? '99+' : unreadCount }}
        </span>
      </button>

      <span class="user">{{ auth.name || '同学' }}</span>
      <el-button text size="small" @click="signOut">退出</el-button>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 10;
  height: 56px;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-bottom: 1px solid var(--color-border, #e4e7ed);
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-family: var(--font-heading);
  font-size: 18px;
  color: var(--color-primary, #0d9488);
}
.paw {
  font-size: 20px;
}
.right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.admin-entry {
  position: relative;
  display: inline-flex;
  align-items: center;
}
/* 包了一层 span 后，Element Plus 的相邻按钮间距不再生效，交给 .right 的 gap */
.admin-entry .el-button {
  margin-left: 0;
}
.admin-dot {
  position: absolute;
  top: 1px;
  right: 1px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ef4444;
  /* 白色描边让红点从按钮文字上"浮"起来 */
  box-shadow: 0 0 0 2px #fff;
  pointer-events: none;
}
.user {
  font-size: 14px;
  color: var(--color-muted-foreground, #475569);
}

.bell {
  position: relative;
  border: none;
  background: transparent;
  padding: 4px;
  cursor: pointer;
  color: #64748b;
}
.bell:hover {
  color: var(--color-primary, #f97316);
}
.bell svg {
  width: 20px;
  height: 20px;
  fill: currentColor;
  display: block;
}
.badge {
  position: absolute;
  top: -2px;
  right: -4px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: #ef4444;
  color: #fff;
  font-size: 10px;
  line-height: 16px;
  text-align: center;
}
</style>
