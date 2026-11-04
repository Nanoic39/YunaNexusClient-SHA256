import type { RouteRecordRaw } from 'vue-router'
export const adminRoutes: RouteRecordRaw = {
  path: '/console',
  component: () => import('../layouts/AdminShell.vue'),
  meta: { requiresAdmin: true },
  children: [
    { path: '', redirect: '/console/users' },
    // 门户内容里的主行动按钮指向控制台总览；当前仅开放用户管理，先做重定向避免 404
    { path: 'dashboard', redirect: '/console/users' },
    {
      path: 'users',
      name: 'users',
      component: () => import('../features/admin/users/pages/UserList.vue'),
      meta: { title: '用户管理' },
    },
    {
      path: 'content',
      name: 'content',
      component: () => import('../features/admin/content/pages/ContentEditor.vue'),
      meta: { title: '门户内容' },
    },
  ],
}
