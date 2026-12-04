<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { request, assetUrl } from '../api'
import { useAsync } from '../composables/useAsync'
import AppHeader from '../components/AppHeader.vue'
import type { Post, PostFeed } from '../types/post'

const router = useRouter()
const posts = ref<Post[]>([])
const nextCursor = ref<string | null>(null)
const loadingMore = ref(false)

// 首页：用 useAsync 管三态，但数据要跨页追加，所以自己维护数组
const { loading, error, run: loadFirstPage } = useAsync<PostFeed>(async () => {
  const feed = await request<PostFeed>('/posts?limit=12')
  posts.value = feed.items
  nextCursor.value = feed.nextCursor
  return feed
})

async function loadMore() {
  if (!nextCursor.value || loadingMore.value) return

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

onMounted(loadFirstPage)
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

    <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" class="mt" />

    <el-skeleton v-else-if="loading" :rows="6" animated class="mt" />

    <el-empty v-else-if="posts.length === 0" description="还没有人发帖，来做第一个吧" class="mt" />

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
          />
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
.mt {
  margin-top: 20px;
}
.post-card {
  margin-bottom: 16px;
  cursor: pointer;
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
</style>
