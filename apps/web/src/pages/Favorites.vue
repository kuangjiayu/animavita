<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import AppHeader from '../components/AppHeader.vue'
import PetCard from '../features/pets/components/PetCard.vue'
import { useFavoritePetsQuery } from '../features/pets/composables/usePets'

const router = useRouter()
const { data: pets, isLoading, error } = useFavoritePetsQuery()
const errorMessage = computed(() =>
  error.value instanceof Error ? error.value.message : '',
)
</script>

<template>
  <AppHeader />
  <div class="page">
    <div class="page-head">
      <div>
        <h2 class="title">我的收藏</h2>
        <p class="sub">收藏的宠物会一直留在这里，即使已经下架</p>
      </div>
      <el-button text @click="router.push('/pets')">‹ 返回宠物</el-button>
    </div>

    <el-alert v-if="errorMessage" :title="errorMessage" type="error" show-icon :closable="false" class="mt" />
    <el-skeleton v-else-if="isLoading" :rows="4" animated class="mt" />
    <el-empty v-else-if="!pets || pets.length === 0" description="还没有收藏任何宠物" class="mt" />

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
.mt {
  margin-top: 20px;
}
</style>
