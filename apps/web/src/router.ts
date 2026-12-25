import { createRouter, createWebHistory } from 'vue-router'
import { useAuth } from './stores/auth'
import { isAdminForbiddenPath } from './utils/roles'

// 路由级懒加载：每个页面单独打一个 chunk，首屏不用下载后台、聊天、社区这些代码
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/pets' },
    { path: '/login', name: 'login', component: () => import('./pages/Login.vue') },
    { path: '/pets', name: 'pets', component: () => import('./pages/Pets.vue') },
    { path: '/pets/favorites', name: 'favorites', component: () => import('./pages/Favorites.vue') },
    { path: '/pets/new', name: 'pet-new', component: () => import('./pages/PetForm.vue') },
    { path: '/pets/:id', name: 'pet-detail', component: () => import('./pages/PetDetail.vue') },
    { path: '/requests', name: 'requests', component: () => import('./pages/Requests.vue') },
    { path: '/community', name: 'community', component: () => import('./pages/Community.vue') },
    { path: '/community/new', name: 'post-new', component: () => import('./pages/PostForm.vue') },
    { path: '/community/:id', name: 'post-detail', component: () => import('./pages/PostDetail.vue') },
    { path: '/register', name: 'register', component: () => import('./pages/Register.vue') },
    { path: '/terms', name: 'terms', component: () => import('./pages/Terms.vue') },
    { path: '/privacy', name: 'privacy', component: () => import('./pages/Privacy.vue') },
    { path: '/notifications', name: 'notifications', component: () => import('./pages/Notifications.vue') },
    { path: '/admin', name: 'admin', component: () => import('./pages/Admin.vue') },
    { path: '/follow-ups', name: 'follow-ups', component: () => import('./pages/FollowUps.vue') },
    { path: '/chat', name: 'chat', component: () => import('./pages/Chat.vue') },
    { path: '/chat/:id', name: 'chat-room', component: () => import('./pages/Chat.vue') },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuth()
  // 页面重载时先尝试用 refresh cookie 恢复会话，再判断路由权限
  await auth.initialize()

  // 登录/注册页与协议页都不要求登录；但已登录时只把「登录/注册」重定向走，
  // 协议页仍然可看（比如从注册页点进去，登录后也需要能打开）
  const isAuthPage = to.path === '/login' || to.path === '/register'
  const isPublic =
    isAuthPage || to.path === '/terms' || to.path === '/privacy'
  if (!auth.token && !isPublic) return '/login'
  if (auth.token && isAuthPage) return '/pets'

  if (auth.token && !auth.role) {
    // 登录时角色缓存会被清空：
    // - 列表页要按角色决定标题与数据源
    // - 管理页与成员页要按角色决定是否放行
    const needsRole =
      to.path === '/pets' ||
      to.path === '/admin' ||
      isAdminForbiddenPath(to.path)

    if (needsRole) {
      try {
        await auth.loadRole()
      } catch {
        // 网络失败时保持空角色：列表页会进入错误态，管理页会被下面的判断挡回
      }
    }
  }

  // 管理后台只对 admin 开放；普通用户回宠物列表，避免接口 401 把人登出
  if (auth.token && to.path === '/admin' && auth.role !== 'admin') {
    return '/pets'
  }

  // 成员专属页面：管理员回审核后台
  if (auth.token && isAdminForbiddenPath(to.path) && auth.role === 'admin') {
    return '/admin'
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
