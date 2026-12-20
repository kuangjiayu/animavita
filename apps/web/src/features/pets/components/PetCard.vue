<script setup lang="ts">
import type { Pet } from '../types/pet.types'
import { label } from '../../../utils/labels'

const props = defineProps<{ pet: Pet }>()

// 组件不自己跳路由，只把"用户点了这只宠物"通知出去 —— 可测试、可复用
const emit = defineEmits<{ (e: 'open', pet: Pet): void }>()

// 键盘用户：回车 / 空格等同于点击
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    emit('open', props.pet)
  }
}
</script>

<template>
  <el-card
    class="pet-card"
    shadow="hover"
    :body-style="{ padding: '0' }"
    tabindex="0"
    role="button"
    :aria-label="`查看 ${pet.name} 的详情，${pet.breed}`"
    @keydown="onKeydown"
  >
    <div class="cover-wrap">
      <el-image
        v-if="pet.photos[0]"
        :src="pet.photos[0]"
        :alt="`${pet.name} 的照片`"
        fit="cover"
        class="cover"
        loading="lazy"
      >
        <!-- 图片挂了（地址失效/被删）也给个像样的占位，而不是一片 FAILED -->
        <template #error>
          <div class="cover-fallback">
            <span class="fallback-icon">🐾</span>
            <span>暂无图片</span>
          </div>
        </template>
      </el-image>
      <div v-else class="cover-fallback">
        <span class="fallback-icon">🐾</span>
        <span>暂无图片</span>
      </div>
      <el-tag class="type-tag" effect="dark" round>{{ label(pet.type) }}</el-tag>
      <el-tag
        v-if="pet.status !== 'available'"
        class="status-tag"
        :type="pet.status === 'adopted' ? 'success' : 'info'"
        effect="dark"
        round
      >
        {{ pet.status === 'adopted' ? '已领养' : '已下架' }}
      </el-tag>
    </div>

    <div class="body">
      <h3 class="pet-name">{{ pet.name }}</h3>
      <p class="pet-breed">{{ pet.breed }}</p>
      <p v-if="pet.ownerName" class="pet-owner">送养人：{{ pet.ownerName }}</p>

      <div class="tags">
        <el-tag size="small" type="success" effect="plain" round>
          {{ label(pet.maturity) }}
        </el-tag>
        <el-tag size="small" type="info" effect="plain" round>{{ label(pet.size) }}</el-tag>
      </div>

      <el-button type="primary" plain class="detail-btn" @click="emit('open', pet)">
        查看详情
      </el-button>
    </div>
  </el-card>
</template>

<style scoped>
.pet-card {
  margin-bottom: 20px;
  overflow: hidden;
  transition: transform 180ms ease-out, box-shadow 180ms ease-out;
}
.pet-card:hover {
  transform: translateY(-3px);
  box-shadow: var(--shadow-lg);
}
.cover-wrap {
  position: relative;
}
.cover {
  width: 100%;
  height: 180px;
  display: block;
  background: var(--color-muted, #e8f1f4);
}
.type-tag {
  position: absolute;
  top: 10px;
  left: 10px;
}
.status-tag {
  position: absolute;
  top: 10px;
  right: 10px;
}
.body {
  padding: 14px 16px 16px;
  text-align: left;
}
.pet-name {
  margin: 0;
  font-size: 18px;
  color: var(--color-foreground, #9a3412);
}
.pet-breed {
  margin: 4px 0 10px;
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
.pet-owner {
  margin: -4px 0 10px;
  font-size: 12px;
  color: var(--color-muted-foreground, #475569);
}
.tags {
  display: flex;
  gap: 6px;
  margin-bottom: 14px;
}
.detail-btn {
  width: 100%;
  border-radius: 8px;
}
.cover-fallback {
  width: 100%;
  height: 180px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: #f6efe7;
  color: #a8a29e;
  font-size: 12px;
}
.fallback-icon {
  font-size: 26px;
  opacity: 0.7;
}
</style>
