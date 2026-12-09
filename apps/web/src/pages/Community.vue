<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { request, assetUrl } from '../api'
import { useAsync } from '../composables/useAsync'
import AppHeader from '../components/AppHeader.vue'
import type { Post, PostFeed } from '../types/post'

type Tab = 'all' | 'liked' | 'favorited'

const router = useRouter()
const posts = ref<Post[]>([])
const nextCursor = ref<string | null>(null)
const loadingMore = ref(false)
const tab = ref<Tab>('all')

/** 骨架屏延迟 180ms 显示：标签切换通常几十毫秒就返回，立刻画骨架会闪一下 */
const showSkeleton = ref(false)
let skeletonTimer: number | undefined

function scheduleSkeleton() {
  cancelSkeleton()
  skeletonTimer = window.setTimeout(() => {
    showSkeleton.value = true
  }, 180)
}

function cancelSkeleton() {
  if (skeletonTimer) window.clearTimeout(skeletonTimer)
  skeletonTimer = undefined
  showSkeleton.value = false
}

const emptyText: Record<Tab, string> = {
  all: '还没有人发帖，来做第一个吧',
  liked: '还没有点赞过任何帖子',
  favorited: '还没有收藏过任何帖子',
}

/** 三个标签对应三个数据源：信息流走游标分页，点赞/收藏是两个独立列表 */
const { error, run: loadFirstPage } = useAsync<PostFeed | Post[]>(
  async () => {
    if (tab.value === 'all') {
      const feed = await request<PostFeed>('/posts?limit=12')
      posts.value = feed.items
      nextCursor.value = feed.nextCursor
      return feed
    }

    const list = await request<Post[]>(
      tab.value === 'liked' ? '/posts/liked' : '/posts/favorited',
    )
    posts.value = list
    nextCursor.value = null // 点赞/收藏列表一次返回，不分页
    return list
  },
)

async function loadMore() {
  if (tab.value !== 'all' || !nextCursor.value || loadingMore.value) return

  loadingMore.value = true
  try {
    const feed = await request<PostFeed>(
      `/posts?limit=12&cursor=${encodeURIComponent(nextCursor.value)}`,
    )
    posts.value = [...posts.value, ...feed.items]
    nextCursor.value = feed.nextCursor
  } finally {
    loadingMore.value = false
  }
}

function formatTime(iso: string) {
  const date = new Date(iso)
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} 小时前`
  return date.toLocaleDateString()
}

// 切换标签就重新拉对应数据源（骨架屏延迟出现，避免闪烁）
watch(tab, async () => {
  scheduleSkeleton()
  await loadFirstPage()
  cancelSkeleton()
})

onMounted(async () => {
  scheduleSkeleton()
  await loadFirstPage()
  cancelSkeleton()
})
</script>

<template>
  <AppHeader />
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="title">宠物社区</h2>
        <p class="sub">晒萌宠、聊养宠经验，所有爱宠人士都能参与</p>
      </div>
      <el-button type="primary" @click="router.push('/community/new')">发帖</el-button>
    </div>

    <!-- 三个标签：信息流 / 我点赞过 / 我收藏过 -->
    <el-radio-group v-model="tab" class="tabs">
      <el-radio-button value="all">全部</el-radio-button>
      <el-radio-button value="liked">我的点赞</el-radio-button>
      <el-radio-button value="favorited">我的收藏</el-radio-button>
    </el-radio-group>

    <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" class="mt" />

    <el-skeleton v-else-if="showSkeleton" :rows="6" animated class="mt" />

    <el-empty v-else-if="posts.length === 0" :description="emptyText[tab]" class="mt" />

    <el-row v-else :gutter="16" class="mt">
      <el-col v-for="post in posts" :key="post.id" :xs="24" :sm="12" :md="8">
        <el-card
          class="post-card"
          shadow="hover"
          :body-style="{ padding: '0' }"
          tabindex="0"
          role="button"
          :aria-label="`查看帖子：${post.content.slice(0, 20)}`"
          @click="router.push(`/community/${post.id}`)"
          @keydown.enter="router.push(`/community/${post.id}`)"
        >
          <el-image
            v-if="post.images.length > 0"
            :src="assetUrl(post.images[0])"
            :alt="`帖子配图`"
            fit="cover"
            class="cover"
            loading="lazy"
          >
            <template #error>
              <div class="cover-text">
                <span class="cover-icon">🐾</span>
                <span>图片加载失败</span>
              </div>
            </template>
          </el-image>

          <!-- 纯文字帖子也给一块同高度的封面，避免网格高低不齐 -->
          <div v-else class="cover-text">
            <p class="cover-excerpt">{{ post.content }}</p>
            <span class="cover-tag">纯文字</span>
          </div>

          <div class="body">
            <p class="content">{{ post.content }}</p>
            <div class="meta">
              <span class="author">{{ post.authorName || '匿名' }}</span>
              <span class="stats">
                <span>♡ {{ post.likeCount }}</span>
                <span>☆ {{ post.favoriteCount }}</span>
                <span class="time">{{ formatTime(post.createdAt) }}</span>
              </span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <div v-if="nextCursor" class="more">
      <el-button :loading="loadingMore" @click="loadMore">加载更多</el-button>
    </div>
  </div>
</template>

<style scoped>
.page {
  max-width: 1040px;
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
.tabs {
  margin-top: 16px;
}
.mt {
  margin-top: 20px;
}
.post-card {
  margin-bottom: 16px;
  cursor: pointer;
  height: 100%;
  display: flex;
  flex-direction: column;
  transition: transform 180ms ease-out;
}
.post-card:hover {
  transform: translateY(-3px);
}
.cover {
  width: 100%;
  height: 200px;
  display: block;
  background: var(--color-muted, #e8f1f4);
}
.body {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 12px 14px 14px;
  text-align: left;
}
.content {
  margin: 0 0 10px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--color-foreground, #9a3412);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.meta {
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.stats {
  display: flex;
  align-items: center;
  gap: 10px;
}
.more {
  text-align: center;
  margin-top: 8px;
}
.cover-text {
  width: 100%;
  height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  background: linear-gradient(135deg, #fde7c8 0%, #fbd9ae 55%, #f8c98f 100%);
  color: #b45309;
  font-size: 12px;
}
.cover-text {
  position: relative;
  padding: 22px 20px 26px;
  align-items: flex-start;
  justify-content: center;
  text-align: left;
}
/* 把正文前几句排成「书封」的样子，代替空白占位 */
.cover-excerpt {
  margin: 0;
  font-size: 15px;
  line-height: 1.75;
  font-weight: 500;
  color: #92400e;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.cover-tag {
  position: absolute;
  right: 14px;
  bottom: 12px;
  padding: 1px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.6);
  color: #b45309;
  font-size: 11px;
  letter-spacing: 0.5px;
}
.cover-icon {
  font-size: 24px;
  opacity: 0.7;
}
</style>
