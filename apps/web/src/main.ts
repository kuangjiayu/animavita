import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { VueQueryPlugin } from '@tanstack/vue-query'
import 'element-plus/dist/index.css'
import './styles/theme.css'
import './style.css'
import App from './App.vue'
import router from './router'
import { elementComponents } from './plugins/element-plus'
import { setUnauthorizedHandler } from './api'
import { useAuth } from './stores/auth'
import { queryClient } from './shared/api/query-client'

const app = createApp(App)
  .use(createPinia())
  .use(VueQueryPlugin, { queryClient })
  .use(router)

// 按需注册 Element Plus：只注册模板里真正用到的组件，避免整库进主包
elementComponents.forEach((component) => app.use(component))

// 401 → 清登录态 → 回登录页（在这里注册，避免 api 层 import store）
setUnauthorizedHandler(() => {
  useAuth().clearSession()
  router.push('/login')
})

app.mount('#app')
