import { createRouter, createWebHistory } from 'vue-router'
import Login from './pages/Login.vue'
import Pets from './pages/Pets.vue'
import PetDetail from './pages/PetDetail.vue'
import Requests from './pages/Requests.vue'
import { useAuth } from './stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/pets' },
    { path: '/login', name: 'login', component: Login },
    { path: '/pets', name: 'pets', component: Pets },
    { path: '/pets/:id', name: 'pet-detail', component: PetDetail },
    { path: '/requests', name: 'requests', component: Requests },
  ],
})

router.beforeEach((to) => {
  const auth = useAuth()
  if (!auth.token && to.path !== '/login') return '/login'
  if (auth.token && to.path === '/login') return '/pets'
})

// 单页应用切换路由时浏览器不会移动焦点，读屏用户会"留在原地"。
// 每次导航后把焦点移到主内容区，键盘与读屏用户才知道页面已经换了。
router.afterEach(() => {
  requestAnimationFrame(() => {
    document.getElementById('main')?.focus()
  })
})

export default router
