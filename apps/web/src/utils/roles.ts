/**
 * 管理员只做审核：这些「成员专属」页面不应该出现在他的可访问范围里。
 * 路由层拦一道，避免通过地址栏直接进入（按钮隐藏只是体验，不是权限）。
 * /pets（只读全部宠物）与 /pets/:id（宠物详情）不在此列，是审核要看的内容。
 */
export function isAdminForbiddenPath(path: string) {
  return (
    path === '/pets/new' ||
    path === '/pets/favorites' ||
    path === '/requests' ||
    path === '/community/new' ||
    path === '/notifications' ||
    path === '/follow-ups' ||
    path === '/chat' ||
    path.startsWith('/chat/')
  )
}
