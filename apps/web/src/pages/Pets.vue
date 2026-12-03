<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { request } from '../api'
import { useAuth } from '../stores/auth'
import { useAsync } from '../composables/useAsync'
import AppHeader from '../components/AppHeader.vue'
import PetCard from '../components/PetCard.vue'
import type { Pet } from '../types'

const router = useRouter()
const auth = useAuth()

const isAdopter = computed(() => auth.role === 'adopter')
const title = computed(() => (isAdopter.value ? '附近的宠物' : '我的宠物'))
const subtitle = computed(() =>
  isAdopter.value ? '按距离推荐，可申请领养' : '你发布的宠物，点卡片查看详情',
)

// 同一份 UI，两种数据源：主人看自己的，领养人看附近的（后端自动排除自己发的和已申请过的）
const { data: pets, loading, error, run: fetchPets } = useAsync<Pet[]>(() =>
  request<Pet[]>(isAdopter.value ? '/pets/nearMe?radius=500' : '/pets/my'),
)

async function load() {
  await auth.loadRole()
  await fetchPets()
}

onMounted(load)
</script>

<template>
  <AppHeader />
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="title">{{ title }}</h2>
        <p class="sub">共 {{ pets?.length ?? 0 }} 只 · {{ subtitle }}</p>
      </div>
      <div class="head-actions">
        <el-button v-if="!isAdopter" type="primary" @click="router.push('/pets/new')">
          发布宠物
        </el-button>
        <el-button text :loading="loading" class="refresh" @click="load">↻ 刷新</el-button>
      </div>
    </div>

    <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" class="mt" />

    <el-skeleton v-else-if="loading" :rows="4" animated class="mt" />

    <el-empty v-else-if="!pets || pets.length === 0" description="还没有宠物" class="mt" />

    <el-row v-else :gutter="20" class="mt">
      <el-col v-for="pet in pets" :key="pet.id" :xs="24" :sm="12" :md="8">
        <PetCard :pet="pet" @open="router.push(`/pets/${pet.id}`)" />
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
.refresh {
  color: var(--color-muted-foreground, #475569);
}
.head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.mt {
  margin-top: 20px;
}
</style>
