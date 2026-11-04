/** 控制台导航：按职能分组，组内为可点击的页面入口。 */
export interface AdminNavItem {
  label: string
  path: string
  icon: string
}

export interface AdminNavGroup {
  label: string
  items: AdminNavItem[]
}

export const adminNavigation: AdminNavGroup[] = [
  {
    label: '账户管理',
    items: [{ label: '用户管理', path: '/console/users', icon: 'users' }],
  },
  {
    label: '内容管理',
    items: [{ label: '门户内容', path: '/console/content', icon: 'layers' }],
  },
]
