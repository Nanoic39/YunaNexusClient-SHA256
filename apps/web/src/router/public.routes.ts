import type { RouteRecordRaw } from 'vue-router'
export const publicRoutes: RouteRecordRaw = {
  path: '/',
  component: () => import('../layouts/PublicShell.vue'),
  meta: { public: true },
  children: [
    {
      path: '',
      name: 'home',
      component: () => import('../features/public/pages/Home.vue'),
      meta: { title: '首页' },
    },
    {
      path: 'about',
      name: 'about',
      component: () => import('../features/public/pages/About.vue'),
      meta: { title: '关于' },
    },
    {
      path: 'terms',
      name: 'terms',
      component: () => import('../features/public/pages/Terms.vue'),
      meta: { title: '服务条款' },
    },
    {
      path: 'privacy',
      name: 'privacy',
      component: () => import('../features/public/pages/Privacy.vue'),
      meta: { title: '隐私政策' },
    },
  ],
}
