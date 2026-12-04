<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuth } from '../stores/auth'

const router = useRouter()
const auth = useAuth()

function signOut() {
  auth.signOut()
  router.push('/login')
}
</script>

<template>
  <header class="app-header">
    <div class="brand" @click="router.push('/pets')">
      <span class="paw">🐾</span>
      <span class="name">Animavita</span>
    </div>
    <div class="right">
      <el-button text size="small" @click="router.push('/pets')">宠物</el-button>
      <el-button text size="small" @click="router.push('/community')">社区</el-button>
      <el-button text size="small" @click="router.push('/requests')">我的申请</el-button>
      <span class="user">{{ auth.name || '同学' }}</span>
      <el-button text size="small" @click="signOut">退出</el-button>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 10;
  height: 56px;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-bottom: 1px solid var(--color-border, #e4e7ed);
}
.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-family: var(--font-heading);
  font-size: 18px;
  color: var(--color-primary, #0d9488);
}
.paw {
  font-size: 20px;
}
.right {
  display: flex;
  align-items: center;
  gap: 12px;
}
.user {
  font-size: 14px;
  color: var(--color-muted-foreground, #475569);
}
</style>
