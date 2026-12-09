<script setup lang="ts">
import { computed, onMounted, reactive, watch } from 'vue'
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
const isAdmin = computed(() => auth.role === 'admin')

const title = computed(() =>
  isAdmin.value ? '全部宠物' : isAdopter.value ? '附近的宠物' : '我的宠物',
)
const subtitle = computed(() => {
  if (isAdmin.value) return '审核视图，仅可查看，点卡片查看详情'
  return isAdopter.value ? '按距离推荐，可申请领养' : '你发布的宠物，点卡片查看详情'
})

const filters = reactive({
  type: '',
  gender: '',
  size: '',
  maturity: '',
})

const hasFilters = computed(() => Object.values(filters).some(Boolean))

function buildQuery() {
  const params = new URLSearchParams({ radius: '500' })

  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value)
  }

  return `/pets/nearMe?${params.toString()}`
}

// 同一份 UI，三种数据源：管理员看全部（只读），主人看自己的，领养人看附近的
const { data: pets, loading, error, run: fetchPets } = useAsync<Pet[]>(() => {
  if (isAdmin.value) return request<Pet[]>('/admin/pets?limit=100')
  return request<Pet[]>(isAdopter.value ? buildQuery() : '/pets/my')
})

async function load() {
  await auth.loadRole()
  await fetchPets()
}

function resetFilters() {
  filters.type = ''
  filters.gender = ''
  filters.size = ''
  filters.maturity = ''
}

// 筛选条件一变就重新查询（服务端过滤，不在前端过滤）
watch(filters, () => fetchPets())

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
        <el-button v-if="isAdopter" @click="router.push('/pets/favorites')">♡ 我的收藏</el-button>
        <!-- 只有送养人能发布；管理员走路由守卫，不会到这里 -->
        <el-button
          v-if="auth.role === 'owner'"
          type="primary"
          @click="router.push('/pets/new')"
        >
          发布宠物
        </el-button>
        <el-button text :loading="loading" class="refresh" @click="load">↻ 刷新</el-button>
      </div>
    </div>

    <div v-if="isAdopter" class="filters">
      <el-select v-model="filters.type" placeholder="物种" clearable class="filter">
        <el-option label="狗" value="dog" />
        <el-option label="猫" value="cat" />
        <el-option label="其他" value="other" />
      </el-select>

      <el-select v-model="filters.gender" placeholder="性别" clearable class="filter">
        <el-option label="公" value="male" />
        <el-option label="母" value="female" />
      </el-select>

      <el-select v-model="filters.size" placeholder="体型" clearable class="filter">
        <el-option label="小型" value="small" />
        <el-option label="中型" value="medium" />
        <el-option label="大型" value="big" />
      </el-select>

      <el-select v-model="filters.maturity" placeholder="年龄段" clearable class="filter">
        <el-option label="幼年" value="puppy" />
        <el-option label="青年" value="young" />
        <el-option label="成年" value="adult" />
        <el-option label="老年" value="senior" />
      </el-select>

      <el-button v-if="hasFilters" text @click="resetFilters">清除筛选</el-button>
    </div>

    <el-alert v-if="error" :title="error" type="error" show-icon :closable="false" class="mt" />

    <el-skeleton v-else-if="loading" :rows="4" animated class="mt" />

    <el-empty
      v-else-if="!pets || pets.length === 0"
      :description="hasFilters ? '没有符合条件的宠物，试试放宽筛选' : '还没有宠物'"
      class="mt"
    />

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
.head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
}
.filter {
  width: 132px;
}
.refresh {
  color: var(--color-muted-foreground, #475569);
}
.mt {
  margin-top: 20px;
}
</style>
