<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '../stores/auth'
import { useNotifications } from '../stores/notifications'

const router = useRouter()
const route = useRoute()
const auth = useAuth()
const notifications = useNotifications()

function signOut() {
  auth.signOut()
  router.push('/login')
}

// 未读数：进页面拉一次、切路由拉一次、每分钟拉一次（没有推送时的简单方案）
let timer: number | undefined

onMounted(() => {
  notifications.refreshUnread()
  timer = window.setInterval(() => notifications.refreshUnread(), 60000)
})

onUnmounted(() => {
  if (timer) window.clearInterval(timer)
})

watch(
  () => route.fullPath,
  () => notifications.refreshUnread(),
)
</script>

<template>
  <header class="app-header">
    <div class="brand" @click="router.push('/pets')">
      <span class="paw">🐾</span>
      <span class="name">Animavita</span>
    </div>
    <div class="right">
      <el-button text size="small" @click="router.push('/pets')">宠物</el-button>
      <el-button text size="small" @click="router.push('/community')">社区</el-button>
      <el-button text size="small" @click="router.push('/requests')">我的申请</el-button>

      <button type="button" class="bell" aria-label="消息" @click="router.push('/notifications')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 1 0-14 0v5l-1.6 1.6a1 1 0 0 0 .7 1.7h15.8a1 1 0 0 0 .7-1.7L19 16z"
          />
        </svg>
        <span v-if="notifications.unreadCount > 0" class="badge">
          {{ notifications.unreadCount > 99 ? '99+' : notifications.unreadCount }}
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
