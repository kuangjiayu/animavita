<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import AppHeader from '../components/AppHeader.vue'
import {
  useMarkAllNotificationsReadMutation,
  useNotificationsFeedQuery,
  useUnreadNotificationCountQuery,
} from '../features/notifications/composables/useNotifications'
import type {
  NotificationItem,
  NotificationType,
} from '../features/notifications/types/notification.types'

const router = useRouter()

const {
  data,
  isLoading,
  isFetchingNextPage,
  hasNextPage,
  fetchNextPage,
  error,
} = useNotificationsFeedQuery()
const items = computed(() =>
  data.value?.pages.flatMap((page) => page.items) ?? [],
)
const errorMessage = computed(() => {
  if (items.value.length > 0) return ''
  return error.value instanceof Error ? error.value.message : ''
})

const { data: unreadData } = useUnreadNotificationCountQuery()
const unreadCount = computed(
  () =>
    unreadData.value?.unreadCount ??
    data.value?.pages[0]?.unreadCount ??
    0,
)

const { mutateAsync: markAllReadMutation, isPending: markingAll } =
  useMarkAllNotificationsReadMutation()

const textMap: Record<NotificationType, string> = {
  post_liked: '赞了你的帖子',
  post_favorited: '收藏了你的帖子',
  post_commented: '评论了你的帖子',
  comment_replied: '回复了你的评论',
}

async function loadMore() {
  if (!hasNextPage.value || isFetchingNextPage.value) return

  try {
    await fetchNextPage()
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

async function markAllRead() {
  if (markingAll.value) return

  try {
    await markAllReadMutation()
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

</script>

<template>
  <AppHeader />
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="title">消息</h2>
        <p class="sub">有人点赞、收藏、评论或回复你时会出现在这里</p>
      </div>
      <el-button
        text
        :disabled="unreadCount === 0"
        :loading="markingAll"
        @click="markAllRead"
      >
        全部已读
      </el-button>
    </div>

    <el-alert
      v-if="errorMessage"
      :title="errorMessage"
      type="error"
      show-icon
      :closable="false"
      class="mt"
    />
    <el-skeleton v-else-if="isLoading" :rows="5" animated class="mt" />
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

    <div v-if="hasNextPage" class="more">
      <el-button :loading="isFetchingNextPage" @click="loadMore">加载更多</el-button>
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
