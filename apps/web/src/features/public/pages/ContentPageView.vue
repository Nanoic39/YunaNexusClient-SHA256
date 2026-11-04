<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ContentRenderer } from '@yuna/ui'
import { defaultContent, siteContent, type ContentPage } from '@yuna/core'

/**
 * 内容页视图：按路由路径从 `siteContent` 取页面，逐区块交给 `ContentRenderer` 渲染。
 *
 * 内容以后端门户接口为准（`siteContent.loadPublic()` 在应用启动时拉取），
 * 接口不可用时 store 会回退到本地缓存 / 内置 `defaultContent`，
 * 因此门户在任何情况下都不会空白。
 *
 * 同时承担「自定义页面」的路由出口：管理端新建的页面（`/pricing` 等）由
 * publicRoutes 的兜底子路由进来，路径取当前路由。
 */
interface Props {
  /** 页面路径；缺省取当前路由路径，便于自定义页复用 */
  path?: string
}

const props = defineProps<Props>()

const route = useRoute()
const router = useRouter()

const targetPath = computed(() => props.path ?? route.path)

/** 优先取后端内容；后端缺少该页面时回退到内置默认内容 */
const page = computed<ContentPage | undefined>(() => {
  const fromStore = siteContent.findPage(targetPath.value)
  if (fromStore) return fromStore
  const normalized = siteContent.normalizePath(targetPath.value)
  return defaultContent.pages.find((item) => siteContent.normalizePath(item.path) === normalized)
})

/** 载入完成且两个来源都没有该页面时，才算真正的 404 */
const missing = computed(() => !page.value && !siteContent.meta.loading)

/** hero 区块本身已承担标题职责，其余页面用 description 做导语 */
const lead = computed(() => {
  const current = page.value
  if (!current?.description) return ''
  const hasHero = current.sections.some((section) =>
    section.elements.some((element) => element.type === 'hero'),
  )
  return hasHero ? '' : current.description
})

function onNavigate(path: string): void {
  void router.push(path)
}
</script>
<template>
  <div v-if="page" class="content-page">
    <p v-if="lead" class="content-page__lead">{{ lead }}</p>
    <ContentRenderer
      v-for="section in page.sections"
      :key="section.id"
      :section="section"
      @navigate="onNavigate"
    />
  </div>
  <div v-else-if="missing" class="content-missing">
    <p class="content-missing__label">页面未找到</p>
    <h1>这个页面还没有内容</h1>
    <p>链接可能已失效，或该页面尚未在管理端发布。你可以回到首页继续浏览。</p>
    <RouterLink class="workspace-button primary" to="/">返回首页</RouterLink>
  </div>
</template>
<style scoped>
.content-page {
  display: flex;
  flex-direction: column;
  gap: var(--ws-gap-6);
}
.content-page__lead {
  max-width: var(--ws-article-width);
  color: var(--ws-muted);
  font-size: var(--ws-font-body);
  line-height: 1.9;
}
.content-missing {
  max-width: var(--ws-article-width);
  padding-block: var(--ws-gap-10);
}
.content-missing__label {
  color: var(--yuna-primary);
  font-size: var(--ws-font-caption);
  font-weight: 600;
  margin-bottom: var(--ws-gap-3);
}
.content-missing h1 {
  font-size: var(--ws-font-title);
  margin-bottom: var(--ws-gap-3);
}
.content-missing p {
  color: var(--ws-muted);
  line-height: 1.9;
  margin-bottom: var(--ws-gap-5);
}
</style>
