<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { useAuth } from '../stores/auth'
import { request } from '../api'

type Session = {
  accessToken: string
  refreshToken: string
  name: string
  sessionId: string
}

const router = useRouter()
const auth = useAuth()

const formRef = ref<FormInstance>()
const loading = ref(false)
const agreed = ref(false)

const form = reactive({
  name: '',
  email: '',
  password: '',
  role: 'adopter' as 'adopter' | 'owner',
  // 简化版：位置先用一组默认坐标（真实产品应该是地图选点）
  latitude: 40.7829,
  longitude: -73.9654,
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不对', trigger: 'blur' },
  ],
  password: [{ required: true, min: 8, message: '密码至少 8 位', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }],
}

async function submit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  if (!agreed.value) {
    ElMessage.error('请先阅读并同意用户协议与隐私政策')
    return
  }

  loading.value = true
  try {
    // 第一步：创建账号，后端会直接返回一套会话
    const session = await request<Session>('/auth/signUp', {
      method: 'POST',
      body: JSON.stringify({
        name: form.name,
        email: form.email,
        password: form.password,
      }),
    })
    auth.applySession(session)

    // 第二步：补角色与位置（token 已被 api.ts 自动带上）
    await request('/auth/completeSignUp', {
      method: 'POST',
      body: JSON.stringify({
        role: form.role,
        location: { latitude: form.latitude, longitude: form.longitude },
      }),
    })

    ElMessage.success('注册成功')
    router.push('/pets')
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="register-wrap">
    <el-card class="register-card">
      <h1 class="title">创建账号</h1>
      <p class="subtitle">选择你的身份，之后可以随时切换页面</p>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="你的名字" />
        </el-form-item>

        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" placeholder="you@example.com" />
        </el-form-item>

        <el-form-item label="密码" prop="password">
          <el-input v-model="form.password" type="password" show-password placeholder="至少 8 位" />
        </el-form-item>

        <el-form-item label="我的身份" prop="role">
          <el-radio-group v-model="form.role">
            <el-radio-button value="adopter">我想领养</el-radio-button>
            <el-radio-button value="owner">我想送养</el-radio-button>
          </el-radio-group>
        </el-form-item>

        <el-checkbox v-model="agreed" class="agree">
          我已阅读并同意
          <el-button text type="primary" size="small" @click="router.push('/terms')">
            《用户协议》
          </el-button>
          与
          <el-button text type="primary" size="small" @click="router.push('/privacy')">
            《隐私政策》
          </el-button>
        </el-checkbox>

        <el-button type="primary" class="submit" :loading="loading" @click="submit">
          注册并进入
        </el-button>
      </el-form>

      <p class="foot">
        已有账号？
        <el-button text type="primary" @click="router.push('/login')">去登录</el-button>
      </p>
    </el-card>
  </div>
</template>

<style scoped>
.register-wrap {
  /* 与 Login 一致：按可见视口算高度，避免移动端多出滚动条 */
  min-height: 100svh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-background, #fff7ed);
  padding: 24px 0;
}
.register-card {
  width: 420px;
  border-radius: var(--radius-card, 14px);
  padding: 8px 4px;
}
.title {
  margin: 0;
  text-align: center;
  font-size: 24px;
}
.subtitle {
  margin: 6px 0 18px;
  text-align: center;
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
.submit {
  width: 100%;
  margin-top: 4px;
}
.foot {
  margin: 14px 0 0;
  text-align: center;
  font-size: 13px;
  color: var(--color-muted-foreground, #475569);
}
.agree {
  margin-bottom: 6px;
  font-size: 13px;
}
</style>
