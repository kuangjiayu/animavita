<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { request, assetUrl } from '../api'
import { useAsync } from '../composables/useAsync'
import { useAuth } from '../stores/auth'
import AppHeader from '../components/AppHeader.vue'
import type { Post } from '../types/post'

const route = useRoute()
const router = useRouter()
const auth = useAuth()

const { data: post, loading, error, run: load } = useAsync<Post>(() =>
  request<Post>(`/posts/${route.params.id}`),
)

const isMine = computed(() => !!post.value && post.value.authorId === auth.userId)

const images = computed(() => (post.value?.images ?? []).map((image) => assetUrl(image)))

/* ---------- 手动轮播：scroll-snap + 计数 ---------- */
const track = ref<HTMLElement>()
const activeIndex = ref(0)

function onScroll() {
  const element = track.value
  if (!element) return

  activeIndex.value = Math.round(element.scrollLeft / element.clientWidth)
}

function go(direction: -1 | 1) {
  const element = track.value
  if (!element) return

  element.scrollBy({ left: element.clientWidth * direction, behavior: 'smooth' })
}

function formatTime(iso: string) {
  const date = new Date(iso)
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} 小时前`
  return date.toLocaleDateString()
}

async function remove() {
  if (!post.value) return

  try {
    await request(`/posts/${post.value.id}`, { method: 'DELETE' })
    ElMessage.success('已删除')
    router.push('/community')
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

onMounted(load)
</script>

<template>
  <AppHeader />
  <div class="page">
    <el-button text class="back" @click="router.push('/community')">‹ 返回社区</el-button>

    <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" class="mt" />
    <el-skeleton v-else-if="loading" :rows="8" animated class="mt" />

    <div v-else-if="post" class="sheet">
      <!-- 左侧：图片轮播 -->
      <section class="media" :class="{ empty: images.length === 0 }">
        <template v-if="images.length > 0">
          <div ref="track" class="track" @scroll.passive="onScroll">
            <img
              v-for="(image, index) in images"
              :key="image"
              :src="image"
              :alt="`配图 ${index + 1}`"
              class="slide"
              loading="lazy"
            />
          </div>

          <template v-if="images.length > 1">
            <button class="nav prev" type="button" aria-label="上一张" @click="go(-1)">‹</button>
            <button class="nav next" type="button" aria-label="下一张" @click="go(1)">›</button>
            <span class="counter">{{ activeIndex + 1 }}/{{ images.length }}</span>
            <div class="dots">
              <span
                v-for="(image, index) in images"
                :key="image"
                class="dot"
                :class="{ on: index === activeIndex }"
              />
            </div>
          </template>
        </template>

        <p v-else class="no-image">这条帖子没有配图</p>
      </section>

      <!-- 右侧：作者 + 正文 -->
      <section class="panel">
        <header class="author">
          <div class="avatar">{{ (post.authorName || '匿')[0] }}</div>
          <div class="who">
            <span class="name">{{ post.authorName || '匿名' }}</span>
            <span class="time">{{ formatTime(post.createdAt) }}</span>
          </div>
          <el-button v-if="isMine" text type="danger" size="small" @click="remove">删除</el-button>
        </header>

        <p class="content">{{ post.content }}</p>

        <footer class="meta">
          <span>{{ new Date(post.createdAt).toLocaleString() }}</span>
        </footer>

        <el-divider class="divider" />

        <p class="placeholder">评论功能下一步上线，之后这里会显示所有爱宠人士的讨论。</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.page {
  max-width: 1040px;
  margin: 0 auto;
  padding: 16px 20px 48px;
}
.back {
  color: var(--color-muted-foreground, #475569);
}
.mt {
  margin-top: 16px;
}

/* 小红书式：左图右文 */
.sheet {
  display: flex;
  margin-top: 6px;
  background: var(--color-surface, #fffdf9);
  border: 1px solid var(--color-border, #fed7aa);
  border-radius: 16px;
  overflow: hidden;
  min-height: 520px;
}

.media {
  position: relative;
  flex: 0 0 56%;
  background: #111;
  display: flex;
  align-items: center;
  justify-content: center;
}
.media.empty {
  background: var(--color-muted, #f3ede6);
}

/* 轮播：横向滚动 + 吸附，手动滑动/滚轮都行 */
.track {
  display: flex;
  width: 100%;
  height: 100%;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}
.track::-webkit-scrollbar {
  display: none;
}
.slide {
  flex: 0 0 100%;
  width: 100%;
  height: 100%;
  object-fit: contain;
  scroll-snap-align: center;
  background: #111;
}

.nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(0, 0, 0, 0.45);
  color: #fff;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
  opacity: 0;
  transition: opacity 160ms ease-out;
}
.media:hover .nav,
.nav:focus-visible {
  opacity: 1;
}
.prev {
  left: 12px;
}
.next {
  right: 12px;
}

.counter {
  position: absolute;
  right: 12px;
  bottom: 12px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  font-size: 12px;
}

.dots {
  position: absolute;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%);
  display: flex;
  gap: 6px;
}
.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.4);
}
.dot.on {
  background: #fff;
}

.no-image {
  color: var(--color-muted-foreground, #475569);
  font-size: 13px;
}

.panel {
  flex: 1;
  padding: 20px 22px 24px;
  text-align: left;
  display: flex;
  flex-direction: column;
}

.author {
  display: flex;
  align-items: center;
  gap: 10px;
}
.avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--color-primary, #f97316);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
}
.who {
  display: flex;
  flex-direction: column;
  flex: 1;
}
.name {
  font-weight: 600;
  color: var(--color-foreground, #9a3412);
}
.time {
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}

.content {
  margin: 16px 0 0;
  font-size: 15px;
  line-height: 1.85;
  white-space: pre-wrap;
  color: var(--color-foreground, #7c2d12);
}

.meta {
  margin-top: 14px;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}

.divider {
  margin: 18px 0 14px;
}

.placeholder {
  margin: 0;
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}

/* 窄屏：上下堆叠，图片区固定高度 */
@media (max-width: 820px) {
  .sheet {
    flex-direction: column;
  }
  .media {
    flex: none;
    height: 320px;
  }
}
</style>
