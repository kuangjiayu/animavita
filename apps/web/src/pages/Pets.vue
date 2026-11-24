<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../stores/auth'
import { request } from '../api'
import AppHeader from '../components/AppHeader.vue'

type Pet = { id: string; name: string; breed: string; type: string; size: string; photos: string[] }

const router = useRouter()
const auth = useAuth()

const pets = ref<Pet[]>([])
const loading = ref(true)
const error = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    pets.value = await request<Pet[]>('/pets/my', {
      headers: { Authorization: `Bearer ${auth.token}` },
    })
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <AppHeader />
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="title">我的宠物</h2>
        <p class="sub">共 {{ pets.length }} 只 · 点卡片查看详情</p>
      </div>
      <el-button text :loading="loading" @click="load" class="refresh">↻ 刷新</el-button>
    </div>

    <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" class="mt" />

    <el-skeleton v-else-if="loading" :rows="4" animated class="mt" />

    <el-empty v-else-if="pets.length === 0" description="还没有宠物" class="mt" />

    <el-row v-else :gutter="20" class="mt">
      <el-col v-for="pet in pets" :key="pet.id" :xs="24" :sm="12" :md="8">
        <el-card class="card" shadow="hover" :body-style="{ padding: '0' }">
          <div class="cover-wrap">
            <el-image :src="pet.photos[0]" fit="cover" class="cover" />
            <el-tag class="type-tag" effect="dark" round>{{ pet.type }}</el-tag>
          </div>
          <div class="body">
            <h3 class="pet-name">{{ pet.name }}</h3>
            <p class="pet-breed">{{ pet.breed }}</p>
            <div class="tags">
              <el-tag size="small" type="success" effect="plain" round>{{ pet.maturity }}</el-tag>
              <el-tag size="small" type="info" effect="plain" round>{{ pet.size }}</el-tag>
            </div>
            <el-button type="primary" plain class="detail-btn" @click="router.push(`/pets/${pet.id}`)">
              查看详情
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.page {
  max-width: 1040px;
  margin: 0 auto;
  padding: 28px 24px 48px;
}
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.refresh {
  color: var(--color-muted-foreground, #475569);
}
.title {
  margin: 0;
  font-size: 24px;
  color: var(--color-foreground, #134e4a);
}
.sub {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
.mt {
  margin-top: 20px;
}
.card {
  margin-bottom: 20px;
  overflow: hidden;
  transition: transform 180ms ease-out, box-shadow 180ms ease-out;
}
.card:hover {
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
.body {
  padding: 14px 16px 16px;
  text-align: left;
}
.pet-name {
  margin: 0;
  font-size: 18px;
  color: var(--color-foreground, #134e4a);
}
.pet-breed {
  margin: 4px 0 10px;
  font-size: 13px;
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
</style>
