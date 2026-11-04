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
    {
      // 管理端新建的自定义页面（导航标记为展示的页面由此可达）；
      // 静态路由优先级更高，因此 /login、/console 等不受影响。
      path: ':pathMatch(.*)*',
      name: 'content-page',
      component: () => import('../features/public/pages/ContentPageView.vue'),
      meta: { title: '页面' },
    },
  ],
}
