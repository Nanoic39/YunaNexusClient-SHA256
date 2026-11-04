import { createApp } from 'vue'
import '@yuna/theme/styles.css'
import './app/workspace.css'
import App from './App.vue'
import { siteContent } from '@yuna/core'
async function start() {
  if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCK === 'true') {
    const { startMock } = await import('@yuna/core/mock')
    await startMock()
  }
  const { router } = await import('./router')
  createApp(App).use(router).mount('#app')
  // 门户内容：先渲染内置默认内容，再由后端内容覆盖，避免首屏空白或闪烁
  void siteContent.loadPublic()
}
void start()
