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
 */
interface Props {
  /** 页面路径；缺省取当前路由路径，便于后续做自定义页 */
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
</style>
