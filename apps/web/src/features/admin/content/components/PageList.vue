<script setup lang="ts">
import { ref, watch } from 'vue'
import type { ContentPage } from '@yuna/core'

/**
 * 页面列表（编辑器左栏）。
 *
 * 纯展示 + 事件：排序、删除、新建都交给 `useContentEditor`，
 * 组件自身只保留「待确认删除的页面 id」这一份 UI 状态。
 */
interface Props {
  pages: ContentPage[]
  selectedId: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (e: 'select', id: string): void
  (e: 'add'): void
  (e: 'remove', id: string): void
  (e: 'move', id: string, delta: number): void
}>()

/** 正在二次确认删除的页面：行内切换为「确认删除 / 取消」，避免误删整页内容 */
const pendingRemoveId = ref('')

watch(
  () => props.selectedId,
  () => {
    pendingRemoveId.value = ''
  },
)

function onSelect(id: string): void {
  pendingRemoveId.value = ''
  if (id !== props.selectedId) emit('select', id)
}

function onAdd(): void {
  pendingRemoveId.value = ''
  emit('add')
}

function onMove(id: string, delta: number): void {
  pendingRemoveId.value = ''
  emit('move', id, delta)
}

function onRemove(id: string): void {
  pendingRemoveId.value = ''
  emit('remove', id)
}
</script>

<template>
  <aside class="page-list" aria-label="页面列表">
    <header class="page-list__head">
      <h2 class="page-list__title">页面</h2>
      <button type="button" class="workspace-button primary page-list__add" @click="onAdd">
        新建页面
      </button>
    </header>

    <ul v-if="props.pages.length" class="page-list__items">
      <li
        v-for="(page, index) in props.pages"
        :key="page.id"
        class="page-list__item"
        :class="{ 'is-selected': page.id === props.selectedId }"
      >
        <button
          type="button"
          class="page-list__select"
          :aria-current="page.id === props.selectedId ? 'page' : undefined"
          @click="onSelect(page.id)"
        >
          <span class="page-list__row">
            <span class="page-list__name">{{ page.title || '未命名页面' }}</span>
            <span v-if="page.nav" class="page-list__badge">导航</span>
          </span>
          <span class="page-list__path">{{ page.path }}</span>
        </button>

        <div class="page-list__ops">
          <template v-if="pendingRemoveId === page.id">
            <button
              type="button"
              class="page-list__op is-danger"
              :aria-label="`确认删除页面 ${page.title}`"
              @click="onRemove(page.id)"
            >
              确认删除
            </button>
            <button
              type="button"
              class="page-list__op"
              :aria-label="`取消删除页面 ${page.title}`"
              @click="pendingRemoveId = ''"
            >
              取消
            </button>
          </template>
          <template v-else>
            <button
              type="button"
              class="page-list__op"
              :disabled="index === 0"
              :aria-label="`上移页面 ${page.title}`"
              @click="onMove(page.id, -1)"
            >
              上移
            </button>
            <button
              type="button"
              class="page-list__op"
              :disabled="index === props.pages.length - 1"
              :aria-label="`下移页面 ${page.title}`"
              @click="onMove(page.id, 1)"
            >
              下移
            </button>
            <button
              type="button"
              class="page-list__op is-danger"
              :aria-label="`删除页面 ${page.title}`"
              @click="pendingRemoveId = page.id"
            >
              删除
            </button>
          </template>
        </div>
      </li>
    </ul>

    <p v-else class="page-list__empty">还没有页面，先新建一个。</p>
  </aside>
</template>

<style scoped>
.page-list {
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

.page-list__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--ws-gap-2);
  padding: var(--ws-gap-3) var(--ws-gap-4);
  border-bottom: 1px solid var(--ws-line);
}

.page-list__title {
  margin: 0;
  font-size: var(--ws-font-body);
  font-weight: 600;
  color: var(--ws-ink);
}

.page-list__add {
  flex: none;
}

.page-list__items {
  flex: 1;
  min-height: 0;
  margin: 0;
  padding: var(--ws-gap-2);
  list-style: none;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.page-list__item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ws-gap-1) var(--ws-gap-2);
  padding: var(--ws-gap-2) var(--ws-gap-2) var(--ws-gap-2) var(--ws-gap-3);
  border: 1px solid transparent;
  border-radius: var(--ws-radius);
  transition:
    background-color 0.15s,
    border-color 0.15s;
}

.page-list__item + .page-list__item {
  margin-top: var(--ws-gap-1);
}

.page-list__item:hover {
  background: var(--ws-soft);
}

.page-list__item.is-selected {
  background: var(--ws-selected);
  border-color: var(--ws-line);
  box-shadow: inset 2px 0 0 var(--yuna-primary);
}

.page-list__select {
  display: flex;
  flex: 1 1 148px;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 0;
  padding: var(--ws-gap-1) 0;
  font: inherit;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: var(--ws-radius);
  color: var(--ws-ink);
}

.page-list__row {
  display: flex;
  align-items: center;
  gap: var(--ws-gap-2);
  max-width: 100%;
  min-width: 0;
}

.page-list__name {
  overflow: hidden;
  font-size: var(--ws-font-control);
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-list__badge {
  flex: none;
  padding: 0 var(--ws-gap-2);
  font-size: 11px;
  line-height: 18px;
  color: var(--yuna-primary);
  background: var(--yuna-primary-soft);
  border-radius: var(--ws-radius);
}

.page-list__path {
  max-width: 100%;
  overflow: hidden;
  font-family: var(--yuna-font-mono);
  font-size: var(--ws-font-caption);
  color: var(--ws-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-list__ops {
  display: flex;
  flex: none;
  gap: 2px;
  margin-left: auto;
}

.page-list__op {
  padding: 0 var(--ws-gap-2);
  height: 26px;
  font: inherit;
  font-size: var(--ws-font-caption);
  line-height: 1;
  color: var(--ws-muted);
  cursor: pointer;
  background: transparent;
  border: 1px solid transparent;
  border-radius: calc(var(--ws-radius) - 2px);
  white-space: nowrap;
  transition:
    color 0.15s,
    background-color 0.15s,
    border-color 0.15s;
}

.page-list__op:hover:not(:disabled) {
  color: var(--ws-ink);
  background: var(--ws-panel);
  border-color: var(--ws-line);
}

.page-list__op.is-danger {
  color: var(--yuna-danger);
}

.page-list__op.is-danger:hover:not(:disabled) {
  color: var(--yuna-danger);
  background: var(--yuna-danger-soft);
  border-color: transparent;
}

.page-list__op:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-list__op:focus-visible,
.page-list__select:focus-visible {
  outline: var(--yuna-focus-ring);
  outline-offset: 2px;
}

.page-list__empty {
  margin: 0;
  padding: var(--ws-gap-6) var(--ws-gap-4);
  font-size: var(--ws-font-caption);
  color: var(--ws-muted);
  text-align: center;
}
</style>
