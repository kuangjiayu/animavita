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
import Terms from './pages/Terms.vue'
import Privacy from './pages/Privacy.vue'
import Admin from './pages/Admin.vue'
import { useAuth } from './stores/auth'
import { isAdminForbiddenPath } from './utils/roles'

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
    { path: '/terms', name: 'terms', component: Terms },
    { path: '/privacy', name: 'privacy', component: Privacy },
    { path: '/notifications', name: 'notifications', component: Notifications },
    { path: '/admin', name: 'admin', component: Admin },
    { path: '/follow-ups', name: 'follow-ups', component: FollowUps },
    { path: '/chat', name: 'chat', component: Chat },
    { path: '/chat/:id', name: 'chat-room', component: Chat },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuth()
  // 登录/注册页与协议页都不要求登录；但已登录时只把「登录/注册」重定向走，
  // 协议页仍然可看（比如从注册页点进去，登录后也需要能打开）
  const isAuthPage = to.path === '/login' || to.path === '/register'
  const isPublic =
    isAuthPage || to.path === '/terms' || to.path === '/privacy'
  if (!auth.token && !isPublic) return '/login'
  if (auth.token && isAuthPage) return '/pets'

  if (auth.token && isAdminForbiddenPath(to.path)) {
    // 登录时角色缓存会被清空，这里按需补拉一次：
    // 否则管理员会先看到「我的宠物」再被踢走，按钮仍会闪一下。
    let role = auth.role
    if (!role) {
      try {
        role = await auth.loadRole()
      } catch {
        role = ''
      }
    }
    if (role === 'admin') return '/admin'
  }
})

// 单页应用切换路由时浏览器不会移动焦点，读屏用户会"留在原地"。
// 每次导航后把焦点移到主内容区，键盘与读屏用户才知道页面已经换了。
router.afterEach(() => {
  requestAnimationFrame(() => {
    document.getElementById('main')?.focus()
  })
})

export default router
