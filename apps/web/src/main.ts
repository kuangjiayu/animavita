import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import './styles/theme.css'
import './style.css'
import App from './App.vue'
import router from './router'
import { setUnauthorizedHandler } from './api'
import { useAuth } from './stores/auth'

const app = createApp(App).use(createPinia()).use(router).use(ElementPlus)

// 401 → 清登录态 → 回登录页（在这里注册，避免 api 层 import store）
setUnauthorizedHandler(() => {
  useAuth().signOut()
  router.push('/login')
})

app.mount('#app')
