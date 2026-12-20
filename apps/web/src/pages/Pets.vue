<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../stores/auth'
import AppHeader from '../components/AppHeader.vue'
import PetCard from '../features/pets/components/PetCard.vue'
import { usePetsQuery } from '../features/pets/composables/usePets'
import type { PetFilters } from '../features/pets/types/pet.types'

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

const filters = reactive<PetFilters>({
  type: '',
  gender: '',
  size: '',
  maturity: '',
})

const hasFilters = computed(() => Object.values(filters).some(Boolean))
const roleError = ref('')

const { data: pets, isFetching, error, refetch } = usePetsQuery(
  computed(() => auth.role),
  filters,
)

const loading = computed(() =>
  !auth.role ? !roleError.value : isFetching.value,
)
const errorMessage = computed(
  () =>
    roleError.value ||
    (error.value instanceof Error ? error.value.message : ''),
)

async function ensureRole() {
  if (auth.role) return
  roleError.value = ''
  try {
    await auth.loadRole()
  } catch (e) {
    roleError.value = (e as Error).message
  }
}

async function refresh() {
  if (!auth.role) {
    await ensureRole()
    return
  }
  await refetch()
}

function resetFilters() {
  filters.type = ''
  filters.gender = ''
  filters.size = ''
  filters.maturity = ''
}

onMounted(ensureRole)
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
        <el-button text :loading="loading" class="refresh" @click="refresh">↻ 刷新</el-button>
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

    <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon :closable="false" class="mt" />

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
