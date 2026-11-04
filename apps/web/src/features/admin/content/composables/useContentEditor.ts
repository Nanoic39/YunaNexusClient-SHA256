import { computed, ref } from 'vue'
import {
  siteContent,
  uid,
  type ContentElement,
  type ContentElementType,
  type ContentItem,
  type ContentPage,
  type ContentSection,
} from '@yuna/core'

/**
 * 门户内容编辑器（管理端）。
 *
 * 直接操作 `siteContent.state` 的响应式数据：store 内部对 `state` 做了深层 watch，
 * 在 admin 模式下变更会**防抖 700ms 增量同步**回后端（站点 PUT，页面按 recordId POST/PUT/DELETE），
 * 因此这里不需要显式调用保存接口，只需保证结构合法。
 *
 * 纯结构操作（增删排序、路径校验）都收敛在 `pageOps` / `sectionOps` / `elementOps` / `itemOps`
 * 上，便于单测覆盖，UI 只负责绑定。
 */

/** 新建元素时可选的类型与默认标题 */
export const ELEMENT_TEMPLATES: Array<{
  value: ContentElementType
  label: string
  defaultTitle: string
}> = [
  { value: 'hero', label: '主视觉 Hero', defaultTitle: '' },
  { value: 'text', label: '文本段落', defaultTitle: '小标题' },
  { value: 'list', label: '定义清单', defaultTitle: '清单标题' },
  { value: 'metrics', label: '指标卡', defaultTitle: '关键指标' },
  { value: 'cards', label: '卡片网格', defaultTitle: '卡片标题' },
  { value: 'links', label: '链接组', defaultTitle: '相关链接' },
  { value: 'timeline', label: '时间线', defaultTitle: '进展' },
  { value: 'services', label: '服务状态', defaultTitle: '服务运行状态' },
  { value: 'divider', label: '分隔线', defaultTitle: '' },
]

/** 路径规范化：补前导斜杠、去尾部斜杠 */
export function normalizePath(input: string): string {
  const trimmed = (input ?? '').trim()
  if (!trimmed || trimmed === '/') return '/'
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, '') : '/'
}

/** 页面路径校验：必须站内路径、且不与其它页面冲突 */
export function validatePagePath(
  path: string,
  pages: ContentPage[],
  selfId?: string,
): string {
  const normalized = normalizePath(path)
  if (normalized !== '/' && !/^\/[a-zA-Z0-9\-_/]+$/.test(normalized))
    return '路径只能包含字母、数字、下划线、短横线与斜杠'
  const clash = pages.find(
    (page) => page.id !== selfId && normalizePath(page.path) === normalized,
  )
  return clash ? `路径已被「${clash.title || clash.id}」占用` : ''
}

export function createSection(): ContentSection {
  return { id: uid('sec'), title: '新区块', description: '', elements: [] }
}

export function createElement(type: ContentElementType): ContentElement {
  const template = ELEMENT_TEMPLATES.find((item) => item.value === type)
  const element: ContentElement = {
    id: uid('el'),
    type,
    title: template?.defaultTitle ?? '',
    items: [],
  }
  if (type === 'text') element.text = '在此输入正文。'
  return element
}

export function createItem(): ContentItem {
  return { id: uid('item'), title: '新条目', text: '' }
}

/** 上移 / 下移：越界时原样返回，避免调用方做额外判断 */
export function moveWithin<T>(list: T[], index: number, delta: number): void {
  const target = index + delta
  if (index < 0 || index >= list.length) return
  if (target < 0 || target >= list.length) return
  const [moved] = list.splice(index, 1)
  list.splice(target, 0, moved)
}

export function useContentEditor() {
  const state = siteContent.state
  const meta = siteContent.meta
  const selectedId = ref('')
  const saveError = ref('')

  const pages = computed(() => state.pages)
  const selected = computed<ContentPage | null>(
    () => state.pages.find((page) => page.id === selectedId.value) ?? null,
  )
  const navPages = computed(() => state.pages.filter((page) => page.nav))

  /** 拉取全量内容（含草稿）并开启编辑自动同步 */
  async function load(): Promise<void> {
    await siteContent.loadAdmin()
    if (!selectedId.value || !selected.value) selectedId.value = state.pages[0]?.id ?? ''
  }

  function selectPage(id: string): void {
    selectedId.value = id
  }

  function addPage(): void {
    const taken = new Set(state.pages.map((page) => normalizePath(page.path)))
    let index = 1
    while (taken.has(`/page-${index}`)) index += 1
    const page: ContentPage = {
      id: uid('page'),
      path: `/page-${index}`,
      title: `新页面 ${index}`,
      description: '',
      nav: false,
      sections: [createSection()],
    }
    state.pages.push(page)
    selectedId.value = page.id
  }

  function removePage(id: string): void {
    const index = state.pages.findIndex((page) => page.id === id)
    if (index < 0) return
    state.pages.splice(index, 1)
    if (selectedId.value === id) selectedId.value = state.pages[0]?.id ?? ''
  }

  function movePage(id: string, delta: number): void {
    const index = state.pages.findIndex((page) => page.id === id)
    moveWithin(state.pages, index, delta)
  }

  /** 手动同步一次（用于「立即保存」），返回是否成功 */
  async function flush(): Promise<boolean> {
    saveError.value = ''
    try {
      await siteContent.flushSync()
      return !meta.error
    } catch (error) {
      saveError.value = error instanceof Error ? error.message : '同步失败'
      return false
    } finally {
      if (meta.error && !saveError.value) saveError.value = meta.error
    }
  }

  /** 恢复内置默认内容（会触发一次同步写回后端） */
  function reset(): void {
    siteContent.resetContent()
  }

  return {
    state,
    meta,
    pages,
    selected,
    selectedId,
    navPages,
    saveError,
    load,
    selectPage,
    addPage,
    removePage,
    movePage,
    flush,
    reset,
  }
}

export type ContentEditor = ReturnType<typeof useContentEditor>
