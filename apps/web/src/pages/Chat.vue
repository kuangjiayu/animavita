<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { request } from '../api'
import { useAuth } from '../stores/auth'
import AppHeader from '../components/AppHeader.vue'
import type { ChatMessage, Conversation, MessageFeed } from '../types/chat'

const route = useRoute()
const router = useRouter()
const auth = useAuth()

const conversations = ref<Conversation[]>([])
const messages = ref<ChatMessage[]>([])
const text = ref('')
const loadingList = ref(true)
/**
 * 骨架屏只在「加载超过 180ms」时才显示：
 * 接口通常几十毫秒就回来，立刻画骨架反而会闪一下，观感更差。
 */
const showSkeleton = ref(false)
const sending = ref(false)
const scroller = ref<HTMLElement>()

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

/** 已经完整加载过消息的会话 id，用来区分首次加载与轮询刷新 */
const loadedConversationId = ref('')

const activeId = computed(() => (route.params.id as string) || '')
const active = computed(
  () => conversations.value.find((item) => item.id === activeId.value) ?? null,
)

/** 送养人与领养人看到的引导语不同：一个是被问，一个是去问 */
const isOwner = computed(() => auth.role === 'owner')
const emptyTitle = computed(() =>
  isOwner.value ? '选择左侧的会话继续聊' : '选择左侧的会话开始聊天',
)
const emptyHint = computed(() =>
  isOwner.value
    ? '有人对你的宠物感兴趣时会在这里发起会话，聊过之后再决定是否同意领养'
    : '想知道宠物更多情况？在宠物详情页点「立即沟通」',
)

async function loadConversations() {
  try {
    conversations.value = await request<Conversation[]>('/chat/conversations')
  } catch {
    // 未登录等情况静默
  } finally {
    loadingList.value = false
  }
}

/**
 * silent = true 时不显示骨架屏、不强制滚到底部，
 * 只在消息数量变化时滚到底，避免每 5 秒抖动一次。
 */
async function loadMessages(options: { silent?: boolean } = {}) {
  const conversationId = activeId.value
  if (!conversationId) return

  const firstLoad = loadedConversationId.value !== conversationId

  // 首次进入会话才可能显示骨架屏，且延迟 180ms
  if (firstLoad && !options.silent) scheduleSkeleton()

  try {
    const feed = await request<MessageFeed>(
      `/chat/conversations/${conversationId}/messages`,
    )

    // 请求回来时用户可能已经切到别的会话，丢弃过期结果
    if (activeId.value !== conversationId) return

    const grew = feed.items.length !== messages.value.length
    messages.value = feed.items
    loadedConversationId.value = conversationId
    cancelSkeleton()

    if (!options.silent || grew) await scrollToBottom()
  } catch (e) {
    cancelSkeleton()
    if (!options.silent) ElMessage.error((e as Error).message)
  }
}

async function scrollToBottom() {
  await nextTick()
  const element = scroller.value
  if (element) element.scrollTop = element.scrollHeight
}

async function send() {
  const content = text.value.trim()

  if (!content || !activeId.value || sending.value) return

  sending.value = true
  try {
    await request(`/chat/conversations/${activeId.value}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    })
    text.value = ''
    await Promise.all([loadMessages({ silent: true }), loadConversations()])
    await scrollToBottom()
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    sending.value = false
  }
}

function open(id: string) {
  router.push(`/chat/${id}`)
}

function formatTime(iso: string) {
  const date = new Date(iso)
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)

  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)} 小时前`
  return date.toLocaleDateString()
}

// 切换会话时清空旧消息并重新加载
watch(
  activeId,
  () => {
    messages.value = []
    loadMessages()
  },
  { immediate: true },
)

let poll: number | undefined

onMounted(async () => {
  await auth.loadRole()
  await loadConversations()

  // 简易实时：5 秒静默刷新当前会话，同时刷新会话列表的未读与摘要
  poll = window.setInterval(() => {
    loadMessages({ silent: true })
    loadConversations()
  }, 5000)
})

onUnmounted(() => {
  if (poll) window.clearInterval(poll)
  cancelSkeleton()
})
</script>

<template>
  <AppHeader />
  <div class="page">
    <div class="shell">
      <!-- 左侧会话列表（BOSS 直聘式紧凑行）-->
      <aside class="list">
        <div class="list-head">消息</div>

        <el-skeleton v-if="loadingList" :rows="4" animated class="pad" />
        <el-empty
          v-else-if="conversations.length === 0"
          description="还没有聊天"
          :image-size="72"
        />

        <ul v-else class="conv-list">
          <li
            v-for="conv in conversations"
            :key="conv.id"
            class="conv"
            :class="{ active: conv.id === activeId }"
            @click="open(conv.id)"
          >
            <span class="avatar">{{ (conv.counterpartName || '匿')[0] }}</span>

            <div class="conv-body">
              <div class="conv-line">
                <span class="name">{{ conv.counterpartName || '匿名' }}</span>
                <span class="pet">{{ conv.petName }}</span>
                <span class="time">{{ formatTime(conv.lastMessageAt) }}</span>
              </div>
              <div class="conv-line second">
                <span class="last">{{ conv.lastMessage || '还没有消息' }}</span>
                <span v-if="conv.unreadCount > 0" class="badge">
                  {{ conv.unreadCount }}
                </span>
              </div>
            </div>
          </li>
        </ul>
      </aside>

      <!-- 右侧对话 -->
      <section class="thread">
        <template v-if="active">
          <header class="thread-head">
            <div class="head-info">
              <span class="with">{{ active.counterpartName || '匿名' }}</span>
              <span class="about">{{ active.petName }}</span>
            </div>
            <el-button text @click="router.push(`/pets/${active.petId}`)">查看宠物</el-button>
          </header>

          <div ref="scroller" class="messages">
            <el-skeleton v-if="showSkeleton" :rows="4" animated class="pad" />
            <p v-else-if="messages.length === 0" class="hint">
              还没有消息，先打个招呼吧
            </p>

            <template v-else>
              <div
                v-for="message in messages"
                :key="message.id"
                class="row"
                :class="{ mine: message.senderId === auth.userId }"
              >
                <span class="avatar small">
                  {{
                    message.senderId === auth.userId
                      ? '我'
                      : (active.counterpartName || '对')[0]
                  }}
                </span>
                <div class="bubble">{{ message.content }}</div>
              </div>
            </template>
          </div>

          <footer class="composer">
            <textarea
              v-model="text"
              class="input"
              rows="1"
              maxlength="1000"
              placeholder="输入消息，Ctrl+Enter 发送"
              @keydown.ctrl.enter="send"
            />
            <button type="button" class="send" :disabled="sending" @click="send">
              {{ sending ? '发送中…' : '发送' }}
            </button>
          </footer>
        </template>

        <div v-else class="empty">
          <p>{{ emptyTitle }}</p>
          <p class="hint">{{ emptyHint }}</p>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.page {
  max-width: 1040px;
  margin: 0 auto;
  padding: 16px 20px 32px;
}
.shell {
  display: flex;
  height: min(78vh, 660px);
  border: 1px solid var(--color-border, #fed7aa);
  border-radius: 16px;
  overflow: hidden;
  background: #fff;
}

/* ---------- 左：紧凑会话列表 ---------- */
.list {
  flex: 0 0 320px;
  border-right: 1px solid var(--color-border, #fed7aa);
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.list-head {
  height: 48px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  font-weight: 600;
  color: var(--color-foreground, #9a3412);
  border-bottom: 1px solid var(--color-border, #fed7aa);
}
.conv-list {
  list-style: none;
  margin: 0;
  padding: 4px;
  overflow-y: auto;
  flex: 1;
}
.conv {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border-radius: 10px;
  cursor: pointer;
}
.conv:hover {
  background: #fff7ed;
}
.conv.active {
  background: #ffedd5;
}
.avatar {
  flex: 0 0 34px;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: #fdba74;
  color: #7c2d12;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}
.avatar.small {
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  font-size: 12px;
}
.conv-body {
  flex: 1;
  min-width: 0;
}
.conv-line {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
}
.conv-line.second {
  margin-top: 2px;
}
.name {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-foreground, #7c2d12);
  flex: none;
  max-width: 110px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
/* 宠物名：跟着名字后面，小字 + 另一种颜色 */
.pet {
  font-size: 12px;
  color: #c2410c;
  flex: none;
  max-width: 70px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.time {
  margin-left: auto;
  flex: none;
  font-size: 11px;
  color: #9ca3af;
}
.last {
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.badge {
  margin-left: auto;
  flex: none;
  min-width: 16px;
  height: 16px;
  padding: 0 5px;
  border-radius: 999px;
  background: #ef4444;
  color: #fff;
  font-size: 10px;
  line-height: 16px;
  text-align: center;
}

/* ---------- 右：对话 ---------- */
.thread {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.thread-head {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  border-bottom: 1px solid var(--color-border, #fed7aa);
}
.head-info {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}
.with {
  font-weight: 600;
  color: var(--color-foreground, #9a3412);
}
.about {
  font-size: 12px;
  color: #c2410c;
}
.messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: #fffdf8;
}
.row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.row.mine {
  flex-direction: row-reverse;
}
.bubble {
  max-width: 70%;
  padding: 9px 12px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid var(--color-border, #fed7aa);
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
.row.mine .bubble {
  background: #ffedd5;
  border-color: #fdba74;
}
.hint {
  margin: 0;
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
  text-align: center;
}
.composer {
  display: flex;
  align-items: flex-end;
  gap: 10px;
  padding: 12px 14px;
  border-top: 1px solid var(--color-border, #fed7aa);
}
.input {
  flex: 1;
  resize: none;
  border: none;
  outline: none;
  border-radius: 18px;
  background: #f4f4f5;
  padding: 10px 14px;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;
  max-height: 96px;
}
.send {
  border: none;
  border-radius: 999px;
  padding: 9px 20px;
  background: #f97316;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}
.send:disabled {
  opacity: 0.7;
  cursor: progress;
}
.empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--color-muted-foreground, #475569);
}
.pad {
  padding: 16px;
}

@media (max-width: 860px) {
  .shell {
    flex-direction: column;
    height: auto;
  }
  .list {
    flex: none;
    border-right: none;
    border-bottom: 1px solid var(--color-border, #fed7aa);
    max-height: 220px;
  }
  .thread {
    min-height: 380px;
  }
}
</style>
