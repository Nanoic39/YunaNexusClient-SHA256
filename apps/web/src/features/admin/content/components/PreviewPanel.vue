<script setup lang="ts">
import { computed, ref } from 'vue'
import { ContentRenderer } from '@yuna/ui'
import type { ContentPage, ContentSection } from '@yuna/core'

/**
 * 实时预览（编辑器右栏）。
 *
 * 只负责「换个宽度看真实渲染结果」：每个区块直接交给 `ContentRenderer`，
 * 与用户端页面共用同一套渲染出口，预览里不出现任何编辑控件。
 */
type PreviewDevice = 'desktop' | 'mobile'

interface Props {
  page: ContentPage | null
}

const props = defineProps<Props>()

const device = ref<PreviewDevice>('desktop')

const hasPage = computed(() => props.page !== null)
const pageTitle = computed(() => props.page?.title || props.page?.path || '')
const sections = computed<ContentSection[]>(() => props.page?.sections ?? [])

/** 预览内不跳转：编辑时点链接不应离开当前页面 */
function onPreviewNavigate(): void {
  // 有意忽略 ContentRenderer 的 navigate 事件
}
</script>

<template>
  <section class="preview" aria-label="页面预览">
    <header class="preview__head">
      <div class="preview__heading">
        <h2 class="preview__title">预览</h2>
        <span v-if="hasPage" class="preview__page">{{ pageTitle }}</span>
      </div>
      <div class="preview__devices" role="group" aria-label="预览宽度">
        <button
          type="button"
          class="preview__device"
          :class="{ 'is-active': device === 'desktop' }"
          :aria-pressed="device === 'desktop'"
          @click="device = 'desktop'"
        >
          桌面
        </button>
        <button
          type="button"
          class="preview__device"
          :class="{ 'is-active': device === 'mobile' }"
          :aria-pressed="device === 'mobile'"
          @click="device = 'mobile'"
        >
          移动
        </button>
      </div>
    </header>

    <div class="preview__viewport">
      <div class="preview__frame" :class="`is-${device}`">
        <p v-if="!hasPage" class="preview__empty">从左侧选择一个页面</p>
        <p v-else-if="!sections.length" class="preview__empty">
          这个页面还没有区块，去中间面板添加
        </p>
        <div v-else class="preview__sections">
          <ContentRenderer
            v-for="section in sections"
            :key="section.id"
            :section="section"
            @navigate="onPreviewNavigate"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.preview {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  height: 100%;
  background: var(--ws-panel);
  border: 1px solid var(--ws-line);
  border-radius: var(--ws-radius-lg);
  overflow: hidden;
}

.preview__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--ws-gap-2);
  padding: var(--ws-gap-3) var(--ws-gap-4);
  border-bottom: 1px solid var(--ws-line);
}

.preview__heading {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--ws-gap-2);
  min-width: 0;
}

.preview__title {
  margin: 0;
  font-size: var(--ws-font-body);
  font-weight: 600;
  color: var(--ws-ink);
}

.preview__page {
  overflow: hidden;
  font-size: var(--ws-font-caption);
  color: var(--ws-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preview__devices {
  display: inline-flex;
  flex: none;
  gap: 2px;
  padding: 2px;
  background: var(--ws-soft);
  border: 1px solid var(--ws-line);
  border-radius: var(--ws-radius);
}

.preview__device {
  padding: 0 var(--ws-gap-3);
  height: 26px;
  font: inherit;
  font-size: var(--ws-font-caption);
  line-height: 1;
  color: var(--ws-muted);
  cursor: pointer;
  background: transparent;
  border: 1px solid transparent;
  border-radius: calc(var(--ws-radius) - 2px);
  transition:
    color 0.15s,
    background-color 0.15s;
}

.preview__device:hover {
  color: var(--ws-ink);
}

.preview__device.is-active {
  color: var(--ws-ink);
  background: var(--ws-panel);
  border-color: var(--ws-line);
}

.preview__device:focus-visible {
  outline: var(--yuna-focus-ring);
  outline-offset: 2px;
}

.preview__viewport {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  padding: var(--ws-gap-4);
  overflow: auto;
  overscroll-behavior: contain;
  background: var(--ws-canvas);
}

.preview__frame {
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  margin: 0 auto;
  padding: var(--ws-gap-5);
  background: var(--ws-panel);
  border: 1px solid var(--ws-line);
  border-radius: var(--ws-radius-lg);
}

.preview__frame.is-mobile {
  width: 390px;
  max-width: 100%;
  padding: var(--ws-gap-4);
  border-radius: calc(var(--ws-radius-lg) + 6px);
}

.preview__sections {
  display: flex;
  flex-direction: column;
  gap: var(--ws-gap-5);
  min-width: 0;
}

.preview__empty {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: var(--ws-gap-8) var(--ws-gap-4);
  font-size: var(--ws-font-control);
  color: var(--ws-muted);
  text-align: center;
}
</style>
