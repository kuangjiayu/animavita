import { createRouter, createWebHistory } from 'vue-router'
import Login from './pages/Login.vue'
import Pets from './pages/Pets.vue'
import PetDetail from './pages/PetDetail.vue'
import Requests from './pages/Requests.vue'
import Register from './pages/Register.vue'
import PetForm from './pages/PetForm.vue'
import Community from './pages/Community.vue'
import PostDetail from './pages/PostDetail.vue'
import PostForm from './pages/PostForm.vue'
import Notifications from './pages/Notifications.vue'
import Favorites from './pages/Favorites.vue'
import Chat from './pages/Chat.vue'
import FollowUps from './pages/FollowUps.vue'
import { useAuth } from './stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/pets' },
    { path: '/login', name: 'login', component: Login },
    { path: '/pets', name: 'pets', component: Pets },
    { path: '/pets/favorites', name: 'favorites', component: Favorites },
    { path: '/pets/new', name: 'pet-new', component: PetForm },
    { path: '/pets/:id', name: 'pet-detail', component: PetDetail },
    { path: '/requests', name: 'requests', component: Requests },
    { path: '/community', name: 'community', component: Community },
    { path: '/community/new', name: 'post-new', component: PostForm },
    { path: '/community/:id', name: 'post-detail', component: PostDetail },
    { path: '/register', name: 'register', component: Register },
    { path: '/notifications', name: 'notifications', component: Notifications },
    { path: '/follow-ups', name: 'follow-ups', component: FollowUps },
    { path: '/chat', name: 'chat', component: Chat },
    { path: '/chat/:id', name: 'chat-room', component: Chat },
  ],
})

router.beforeEach((to) => {
  const auth = useAuth()
  const isPublic = to.path === '/login' || to.path === '/register'
  if (!auth.token && !isPublic) return '/login'
  if (auth.token && isPublic) return '/pets'
})

// 单页应用切换路由时浏览器不会移动焦点，读屏用户会"留在原地"。
// 每次导航后把焦点移到主内容区，键盘与读屏用户才知道页面已经换了。
router.afterEach(() => {
  requestAnimationFrame(() => {
    document.getElementById('main')?.focus()
  })
})

export default router
