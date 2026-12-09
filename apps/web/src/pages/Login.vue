<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuth } from '../stores/auth'

const router = useRouter()
const auth = useAuth()

const form = ref({ email: 'owner@email.com', password: 'Password123' })
const loading = ref(false)

async function submit() {
  loading.value = true
  try {
    await auth.signIn(form.value.email, form.value.password)
    ElMessage.success(`欢迎回来，${auth.name || '同学'}`)
    router.push('/pets')
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-wrap">
    <el-card class="login-card">
      <h1 class="title">Animavita</h1>
      <p class="subtitle">宠物领养平台</p>

      <el-form label-position="top" @submit.prevent="submit">
        <el-form-item label="邮箱">
          <el-input v-model="form.email" placeholder="owner@email.com" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" show-password placeholder="Password123" />
        </el-form-item>
        <el-button type="primary" class="submit" :loading="loading" @click="submit">
          登 录
        </el-button>
        <p class="foot">
          还没有账号？
          <el-button text type="primary" @click="router.push('/register')">去注册</el-button>
        </p>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.login-wrap {
  /* svh 是"可见视口高度"，移动端地址栏收起/展开时不会多出一条滚动条 */
  min-height: 100svh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
}
.login-card {
  width: 380px;
  border-radius: 8px;
  padding: 8px 4px;
}
.title {
  margin: 0;
  text-align: center;
  font-size: 24px;
  letter-spacing: 1px;
}
.subtitle {
  margin: 6px 0 20px;
  text-align: center;
  font-size: 13px;
  color: #909399;
}
.submit {
  width: 100%;
  margin-top: 4px;
}
.foot {
  margin: 12px 0 0;
  text-align: center;
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
</style>
