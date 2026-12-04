<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { request } from '../api'
import { useAsync } from '../composables/useAsync'
import { useNotifications } from '../stores/notifications'
import AppHeader from '../components/AppHeader.vue'
import type { NotificationFeed, NotificationItem, NotificationType } from '../types/notification'

const router = useRouter()
const store = useNotifications()

const items = ref<NotificationItem[]>([])
const nextCursor = ref<string | null>(null)
const loadingMore = ref(false)

const { loading, error, run: loadFirstPage } = useAsync<NotificationFeed>(async () => {
  const feed = await request<NotificationFeed>('/notifications')
  items.value = feed.items
  nextCursor.value = feed.nextCursor
  store.unreadCount = feed.unreadCount
  return feed
})

const textMap: Record<NotificationType, string> = {
  post_liked: '赞了你的帖子',
  post_favorited: '收藏了你的帖子',
  post_commented: '评论了你的帖子',
  comment_replied: '回复了你的评论',
}

async function loadMore() {
  if (!nextCursor.value || loadingMore.value) return

  loadingMore.value = true
  try {
    const feed = await request<NotificationFeed>(
      `/notifications?cursor=${encodeURIComponent(nextCursor.value)}`,
    )
    items.value = [...items.value, ...feed.items]
    nextCursor.value = feed.nextCursor
  } finally {
    loadingMore.value = false
  }
}

async function markAllRead() {
  try {
    await store.markAllRead()
    items.value = items.value.map((item) => ({ ...item, read: true }))
    ElMessage.success('已全部标记为已读')
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

function open(item: NotificationItem) {
  router.push(`/community/${item.postId}`)
}

function formatTime(iso: string) {
  const date = new Date(iso)
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} 小时前`
  return date.toLocaleDateString()
}

onMounted(async () => {
  await loadFirstPage()
  await store.refreshUnread()
})
</script>

<template>
  <AppHeader />
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="title">消息</h2>
        <p class="sub">有人点赞、收藏、评论或回复你时会出现在这里</p>
      </div>
      <el-button text :disabled="store.unreadCount === 0" @click="markAllRead">全部已读</el-button>
    </div>

    <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" class="mt" />
    <el-skeleton v-else-if="loading" :rows="5" animated class="mt" />
    <el-empty v-else-if="items.length === 0" description="还没有消息" class="mt" />

    <ul v-else class="list">
      <li
        v-for="item in items"
        :key="item.id"
        class="row"
        :class="{ unread: !item.read }"
        @click="open(item)"
      >
        <span class="dot" />
        <span class="avatar">{{ (item.actorName || '匿')[0] }}</span>
        <div class="body">
          <p class="line">
            <strong>{{ item.actorName || '匿名' }}</strong>
            <span class="action">{{ textMap[item.type] }}</span>
          </p>
          <p v-if="item.postExcerpt" class="excerpt">「{{ item.postExcerpt }}…」</p>
        </div>
        <span class="time">{{ formatTime(item.createdAt) }}</span>
      </li>
    </ul>

    <div v-if="nextCursor" class="more">
      <el-button :loading="loadingMore" @click="loadMore">加载更多</el-button>
    </div>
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
.list {
  list-style: none;
  margin: 18px 0 0;
  padding: 0;
}
.row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 14px 12px;
  border-radius: 12px;
  cursor: pointer;
  transition: background 140ms ease-out;
}
.row:hover {
  background: #fff;
}
.row.unread {
  background: #fff7ed;
}
.dot {
  flex: 0 0 6px;
  width: 6px;
  height: 6px;
  margin-top: 8px;
  border-radius: 50%;
  background: transparent;
}
.row.unread .dot {
  background: #ef4444;
}
.avatar {
  flex: 0 0 32px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #fde68a;
  color: #92400e;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}
.body {
  flex: 1;
  min-width: 0;
}
.line {
  margin: 0;
  font-size: 14px;
  color: var(--color-foreground, #7c2d12);
}
.action {
  margin-left: 6px;
  color: var(--color-muted-foreground, #475569);
}
.excerpt {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.time {
  flex: 0 0 auto;
  font-size: 12px;
  color: #9ca3af;
}
.more {
  text-align: center;
  margin-top: 12px;
}
</style>
