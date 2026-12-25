<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { assetUrl } from '../api'
import { useAuth } from '../stores/auth'
import AppHeader from '../components/AppHeader.vue'
import {
  createEmptyInteractions,
  useDeletePostMutation,
  usePostDetailQuery,
  usePostInteractionsQuery,
  useTogglePostInteractionMutation,
} from '../features/community/composables/usePostDetail'
import {
  useCreatePostCommentMutation,
  useDeletePostCommentMutation,
  usePostCommentsQuery,
} from '../features/community/composables/usePostComments'
import type {
  CommentDto,
  InteractionKind,
} from '../features/community/types/post.types'
import { useCreateReportMutation } from '../features/reports/composables/useReports'
import type {
  ReportReason,
  ReportTargetType,
} from '../features/reports/types/report.types'

const route = useRoute()
const router = useRouter()
const auth = useAuth()
const postId = computed(() => String(route.params.id))

const { data: post, isLoading, error } = usePostDetailQuery(postId)
const errorMessage = computed(() =>
  error.value instanceof Error ? error.value.message : '',
)

const { data: interactionsData } = usePostInteractionsQuery(postId)
const interactions = computed(
  () => interactionsData.value ?? createEmptyInteractions(),
)

const { data: commentsData, error: commentsError } =
  usePostCommentsQuery(postId)
const comments = computed(() => commentsData.value ?? [])
const commentsErrorMessage = computed(() =>
  commentsError.value instanceof Error ? commentsError.value.message : '',
)

const commentText = ref('')
const editorOpen = ref(false)
const replyTo = ref<CommentDto | null>(null)

const roots = computed(() =>
  comments.value.filter((comment) => !comment.parentId),
)

function repliesOf(rootId: string) {
  return comments.value.filter((comment) => comment.parentId === rootId)
}

function startReply(comment: CommentDto) {
  replyTo.value = comment
  editorOpen.value = true
}

function closeEditor() {
  editorOpen.value = false
  replyTo.value = null
}

const isMine = computed(() => !!post.value && post.value.authorId === auth.userId)
const images = computed(() =>
  (post.value?.images ?? []).map((image) => assetUrl(image)),
)

const {
  mutateAsync: toggleInteraction,
  isPending: interactionsPending,
} = useTogglePostInteractionMutation()
const { mutateAsync: createComment, isPending: sending } =
  useCreatePostCommentMutation()
const { mutateAsync: deleteComment } = useDeletePostCommentMutation()
const { mutateAsync: deletePostMutation } = useDeletePostMutation()

/* ---------- 图片手动轮播 ---------- */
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

/* ---------- 点赞 / 收藏 ---------- */
async function toggle(kind: InteractionKind) {
  if (!post.value || interactionsPending.value) return

  const target =
    kind === 'like' ? !interactions.value.liked : !interactions.value.favorited

  try {
    await toggleInteraction({
      postId: post.value.id,
      kind,
      active: target,
    })
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

/* ---------- 评论 ---------- */
function toggleEditor() {
  editorOpen.value = !editorOpen.value
}

async function sendComment() {
  const text = commentText.value.trim()

  if (!text) {
    ElMessage.error('评论不能为空')
    return
  }
  if (sending.value) return

  try {
    await createComment({
      postId: postId.value,
      content: text,
      parentId: replyTo.value ? replyTo.value.id : undefined,
    })
    commentText.value = ''
    closeEditor()
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

async function removeComment(comment: CommentDto) {
  try {
    await deleteComment({ postId: postId.value, commentId: comment.id })
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

const reportOpen = ref(false)
const reportTarget = ref<{ type: ReportTargetType; id: string } | null>(null)
const reportReason = ref<ReportReason>('spam')
const reportDetail = ref('')
const { mutateAsync: createReportMutation, isPending: reporting } =
  useCreateReportMutation()

function openReport(type: ReportTargetType, id: string) {
  reportTarget.value = { type, id }
  reportReason.value = 'spam'
  reportDetail.value = ''
  reportOpen.value = true
}

async function submitReport() {
  if (!reportTarget.value || reporting.value) return

  try {
    await createReportMutation({
      targetType: reportTarget.value.type,
      targetId: reportTarget.value.id,
      reason: reportReason.value,
      detail: reportDetail.value,
    })
    reportOpen.value = false
    ElMessage.success('举报已提交，我们会尽快处理')
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

async function remove() {
  if (!post.value) return

  try {
    await deletePostMutation(post.value.id)
    ElMessage.success('已删除')
    router.push('/community')
  } catch (e) {
    ElMessage.error((e as Error).message)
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

watch(postId, () => {
  activeIndex.value = 0
  commentText.value = ''
  closeEditor()
  reportOpen.value = false
  reportTarget.value = null
  reportDetail.value = ''
})
</script>

<template>
  <AppHeader />
  <div class="page">
    <el-button text class="back" @click="router.push('/community')">‹ 返回社区</el-button>

    <el-alert
      v-if="errorMessage"
      :title="errorMessage"
      type="error"
      show-icon
      :closable="false"
      class="mt"
    />
    <el-skeleton v-else-if="isLoading" :rows="8" animated class="mt" />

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

      <!-- 右侧：作者 / 正文 + 评论 / 底部互动栏 -->
      <section class="panel">
        <header class="head">
          <div class="avatar">{{ (post.authorName || '匿')[0] }}</div>
          <div class="who">
            <span class="name">{{ post.authorName || '匿名' }}</span>
            <span class="time">{{ formatTime(post.createdAt) }}</span>
          </div>
          <el-button v-if="isMine && auth.role !== 'admin'" text type="danger" size="small" @click="remove">删除</el-button>
          <el-button
            v-else-if="auth.role !== 'admin'"
            text
            size="small"
            class="report-btn"
            @click="openReport('post', post.id)"
          >
            举报
          </el-button>
        </header>

        <div class="scroll">
          <p class="content">{{ post.content }}</p>
          <p class="stamp">{{ new Date(post.createdAt).toLocaleString() }}</p>

          <el-divider class="divider" />

          <p class="comments-title">共 {{ comments.length }} 条评论</p>

          <p v-if="commentsErrorMessage && comments.length === 0" class="empty-comments">
            {{ commentsErrorMessage }}
          </p>
          <p v-else-if="comments.length === 0" class="empty-comments">还没有评论，来说两句吧</p>

          <ul v-else class="comments">
            <li v-for="root in roots" :key="root.id" class="thread">
              <div class="comment">
                <span class="c-avatar">{{ (root.authorName || '匿')[0] }}</span>
                <div class="c-body">
                  <div class="c-top">
                    <span class="c-author">{{ root.authorName || '匿名' }}</span>
                    <span class="c-time">{{ formatTime(root.createdAt) }}</span>
                    <button v-if="auth.role !== 'admin'" type="button" class="c-reply" @click="startReply(root)">回复</button>
                    <button
                      v-if="root.authorId !== auth.userId && auth.role !== 'admin'"
                      type="button"
                      class="c-reply"
                      @click="openReport('comment', root.id)"
                    >
                      举报
                    </button>
                    <el-button
                      v-if="(root.authorId === auth.userId || isMine) && auth.role !== 'admin'"
                      text
                      type="danger"
                      size="small"
                      class="c-del"
                      @click="removeComment(root)"
                    >
                      删除
                    </el-button>
                  </div>
                  <p class="c-content">{{ root.content }}</p>
                </div>
              </div>

              <ul v-if="repliesOf(root.id).length" class="replies">
                <li v-for="reply in repliesOf(root.id)" :key="reply.id" class="comment reply">
                  <span class="c-avatar small">{{ (reply.authorName || '匿')[0] }}</span>
                  <div class="c-body">
                    <div class="c-top">
                      <span class="c-author">{{ reply.authorName || '匿名' }}</span>
                      <span v-if="reply.replyToAuthorName || reply.parentAuthorName" class="c-to">
                        回复 @{{ reply.replyToAuthorName || reply.parentAuthorName }}
                      </span>
                      <span class="c-time">{{ formatTime(reply.createdAt) }}</span>
                      <button v-if="auth.role !== 'admin'" type="button" class="c-reply" @click="startReply(reply)">回复</button>
                      <button
                        v-if="reply.authorId !== auth.userId && auth.role !== 'admin'"
                        type="button"
                        class="c-reply"
                        @click="openReport('comment', reply.id)"
                      >
                        举报
                      </button>
                      <el-button
                        v-if="(reply.authorId === auth.userId || isMine) && auth.role !== 'admin'"
                        text
                        type="danger"
                        size="small"
                        class="c-del"
                        @click="removeComment(reply)"
                      >
                        删除
                      </el-button>
                    </div>
                    <p class="c-content">{{ reply.content }}</p>
                  </div>
                </li>
              </ul>
            </li>
          </ul>
        </div>

        <!-- 底部栏：左侧头像 + 说点什么，右侧互动图标（管理员只读，不显示） -->
        <footer v-if="auth.role !== 'admin'" class="bar">
          <button
            v-if="!editorOpen && auth.role !== 'admin'"
            type="button"
            class="trigger"
            @click="toggleEditor"
          >
            <span class="trigger-avatar">{{ (auth.name || '我')[0] }}</span>
            <span class="trigger-text">说点什么…</span>
          </button>

          <div v-else-if="auth.role !== 'admin'" class="editor">
            <div v-if="replyTo" class="replying">
              回复 @{{ replyTo.authorName || '匿名' }}
              <button type="button" class="replying-cancel" @click="closeEditor">×</button>
            </div>
            <textarea
              v-model="commentText"
              class="editor-input"
              rows="1"
              maxlength="500"
              :placeholder="replyTo ? `回复 @${replyTo.authorName || '匿名'}…` : '说点什么…'"
              @keydown.ctrl.enter="sendComment"
            />
            <div class="editor-actions">
              <button type="button" class="btn-send" :disabled="sending" @click="sendComment">
                {{ sending ? '发送中…' : '发送' }}
              </button>
              <button type="button" class="btn-cancel" @click="closeEditor">取消</button>
            </div>
          </div>

          <div v-if="!editorOpen && auth.role !== 'admin'" class="acts">
            <button
              type="button"
              class="act"
              :class="{ on: interactions.liked }"
              :disabled="interactionsPending"
              :aria-pressed="interactions.liked"
              :aria-label="interactions.liked ? '取消点赞' : '点赞'"
              @click="toggle('like')"
            >
              <svg class="ico" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                />
              </svg>
              <span class="count">{{ interactions.likeCount }}</span>
            </button>

            <button
              type="button"
              class="act star"
              :class="{ on: interactions.favorited }"
              :disabled="interactionsPending"
              :aria-pressed="interactions.favorited"
              :aria-label="interactions.favorited ? '取消收藏' : '收藏'"
              @click="toggle('favorite')"
            >
              <svg class="ico" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
                />
              </svg>
              <span class="count">{{ interactions.favoriteCount }}</span>
            </button>

            <button
              type="button"
              class="act"
              aria-label="评论"
              :aria-expanded="editorOpen"
              @click="toggleEditor"
            >
              <svg class="ico bubble" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 3c4.97 0 9 3.36 9 7.5S16.97 18 12 18c-.86 0-1.69-.1-2.46-.29L5 20l1.1-3.3C4.16 15.3 3 13.05 3 10.5 3 6.36 7.03 3 12 3z"
                />
              </svg>
              <span class="count">{{ interactions.commentCount }}</span>
            </button>
          </div>
        </footer>
      </section>
    </div>

    <el-dialog v-model="reportOpen" title="举报内容" width="420px">
      <p class="report-tip">请选择举报原因，我们会在核实后处理</p>

      <el-radio-group v-model="reportReason" class="report-reasons">
        <el-radio value="spam">广告引流 / 垃圾信息</el-radio>
        <el-radio value="abuse">辱骂或人身攻击</el-radio>
        <el-radio value="illegal">违法违规内容</el-radio>
        <el-radio value="other">其他问题</el-radio>
      </el-radio-group>

      <el-input
        v-model="reportDetail"
        type="textarea"
        :rows="3"
        maxlength="200"
        show-word-limit
        placeholder="补充说明（选填）"
      />

      <template #footer>
        <el-button @click="reportOpen = false">取消</el-button>
        <el-button type="danger" :loading="reporting" @click="submitReport">
          提交举报
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.page {
  max-width: 1080px;
  margin: 0 auto;
  padding: 16px 20px 32px;
}
.back {
  color: var(--color-muted-foreground, #475569);
}
.mt {
  margin-top: 16px;
}

.sheet {
  display: flex;
  margin-top: 6px;
  height: min(80vh, 680px);
  background: var(--color-surface, #fffdf9);
  border: 1px solid var(--color-border, #fed7aa);
  border-radius: 16px;
  overflow: hidden;
}

/* ---------- 左：轮播 ---------- */
.media {
  position: relative;
  flex: 0 0 54%;
  background: #111;
  display: flex;
  align-items: center;
  justify-content: center;
}
.media.empty {
  background: var(--color-muted, #f3ede6);
}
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

/* ---------- 右：面板 ---------- */
.panel {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  height: 100%;
  text-align: left;
}

.head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--color-border, #fed7aa);
}
.avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--color-primary, #f97316);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
}
.who {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}
.name {
  font-weight: 600;
  color: var(--color-foreground, #9a3412);
}
.time {
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}

/* 正文 + 评论一起滚动 */
.scroll {
  flex: 1;
  overflow-y: auto;
  padding: 16px 18px 8px;
}

.content {
  margin: 0;
  font-size: 15px;
  line-height: 1.85;
  white-space: pre-wrap;
  color: var(--color-foreground, #7c2d12);
}
.stamp {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.divider {
  margin: 16px 0 12px;
}
.comments-title {
  margin: 0 0 2px;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.empty-comments {
  margin: 0;
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
.comments {
  list-style: none;
  margin: 0;
  padding: 0;
}
.comment {
  display: flex;
  gap: 10px;
  padding: 6px 0;
}
.thread + .thread {
  margin-top: 14px;
}
.replies {
  list-style: none;
  margin: 6px 0 0 38px;
  padding: 0;
  border-left: 2px solid rgba(254, 215, 170, 0.7);
}
.reply {
  padding: 4px 0 4px 10px;
}
.reply + .reply {
  margin-top: 6px;
}
.c-avatar.small {
  flex: 0 0 24px;
  width: 24px;
  height: 24px;
  font-size: 11px;
}
.c-reply {
  border: none;
  background: transparent;
  padding: 0;
  margin-left: 8px;
  font-size: 12px;
  color: #9ca3af;
  cursor: pointer;
}
.c-reply:hover {
  color: var(--color-primary, #f97316);
}
.c-to {
  font-size: 12px;
  color: var(--color-primary, #f97316);
}
.replying {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
  font-size: 12px;
  color: var(--color-primary, #f97316);
}
.replying-cancel {
  border: none;
  background: transparent;
  cursor: pointer;
  color: #9ca3af;
  font-size: 14px;
  line-height: 1;
}
.c-avatar {
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #fde68a;
  color: #92400e;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
}
.c-body {
  flex: 1;
  min-width: 0;
}
.c-top {
  display: flex;
  align-items: center;
  gap: 8px;
}
.c-author {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-foreground, #9a3412);
}
.c-time {
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.c-del {
  margin-left: auto;
}
.c-content {
  margin: 4px 0 0;
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
}

/* 评论输入区：展开在底栏上方 */
/* ---- 底部栏 ---- */
.bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-top: 1px solid var(--color-border, #fed7aa);
  background: #fff;
}

.trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
  height: 40px;
  padding: 0 14px 0 6px;
  border: none;
  border-radius: 999px;
  background: #f4f4f5;
  color: #9ca3af;
  font-size: 14px;
  cursor: text;
  text-align: left;
}
.trigger:hover {
  background: #ededee;
}
.trigger-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--color-primary, #f97316);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  flex: 0 0 28px;
}
.trigger-text {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.acts {
  display: flex;
  align-items: center;
  gap: 20px;
  flex: 0 0 auto;
}
.act {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: none;
  background: transparent;
  padding: 4px 2px;
  font-size: 15px;
  color: #374151;
  cursor: pointer;
  transition: transform 140ms ease-out;
}
.act:active:not(:disabled) {
  transform: scale(0.94);
}
.act:disabled {
  cursor: progress;
  opacity: 0.6;
}
.ico {
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linejoin: round;
}
.act.on {
  color: #fe2c55;
}
.act.on .ico {
  fill: #fe2c55;
  stroke: #fe2c55;
}
.act.star.on {
  color: #f5a623;
}
.act.star.on .ico {
  fill: #f5a623;
  stroke: #f5a623;
}
.count {
  font-variant-numeric: tabular-nums;
}

/* ---- 评论输入 ---- */
.editor {
  flex: 1;
  min-width: 0;
}
.editor-input {
  width: 100%;
  box-sizing: border-box;
  resize: none;
  border: none;
  outline: none;
  border-radius: 999px;
  background: #f4f4f5;
  padding: 12px 20px;
  font-family: inherit;
  font-size: 14px;
  line-height: 1.6;
  color: #374151;
}
.editor-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
}
.btn-send {
  border: none;
  border-radius: 999px;
  padding: 8px 22px;
  background: #fe2c55;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}
.btn-send:disabled {
  opacity: 0.7;
  cursor: progress;
}
.btn-cancel {
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  padding: 8px 22px;
  background: #fff;
  color: #6b7280;
  font-size: 14px;
  cursor: pointer;
}

/* 窄屏：上下堆叠 */
@media (max-width: 860px) {
  .sheet {
    flex-direction: column;
    height: auto;
  }
  .media {
    flex: none;
    height: 320px;
  }
  .panel {
    height: auto;
  }
  .scroll {
    max-height: 46vh;
  }
}
.report-tip {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
.report-reasons {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 14px;
}
.report-btn {
  color: #9ca3af;
}
</style>
