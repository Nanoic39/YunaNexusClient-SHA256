<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import PageList from '../components/PageList.vue'
import PreviewPanel from '../components/PreviewPanel.vue'
import SectionEditor from '../components/SectionEditor.vue'
import { useContentEditor, validatePagePath } from '../composables/useContentEditor'

/**
 * 门户内容编辑器。
 *
 * 三段式布局：页面列表 / 结构编辑 / 实时预览。
 * 所有编辑直接落到 `siteContent.state`，由 store 的深层 watch 防抖同步到后端，
 * 因此本页没有独立的「保存」语义 —— 顶部只展示同步状态，并提供「立即同步」用于强制冲刷。
 */
const {
  state,
  meta,
  pages,
  selected,
  selectedId,
  saveError,
  load,
  selectPage,
  addPage,
  removePage,
  movePage,
  flush,
  reset,
} = useContentEditor()

const busy = ref(false)
const notice = ref('')
const confirmingReset = ref(false)

onMounted(load)

const site = computed(() => state.site)

const pathError = computed(() => {
  const page = selected.value
  if (!page) return ''
  return validatePagePath(page.path, pages.value, page.id)
})

const syncLabel = computed(() => {
  if (meta.loading) return '正在载入内容…'
  if (meta.syncing) return '正在保存…'
  if (meta.error) return '同步失败'
  if (meta.lastSyncedAt) return `已保存 ${new Date(meta.lastSyncedAt).toLocaleTimeString('zh-CN')}`
  return '与后端一致'
})

const syncTone = computed(() => {
  if (meta.error) return 'error'
  if (meta.syncing || meta.loading) return 'busy'
  return 'ok'
})

async function saveNow(): Promise<void> {
  if (busy.value) return
  busy.value = true
  notice.value = ''
  const ok = await flush()
  notice.value = ok ? '已同步到后端' : saveError.value || '同步失败'
  busy.value = false
}

function resetContent(): void {
  if (!confirmingReset.value) {
    confirmingReset.value = true
    return
  }
  confirmingReset.value = false
  reset()
  notice.value = '已恢复内置默认内容，正在同步…'
}
</script>
<template>
  <div class="content-editor">
    <header class="editor-head">
      <div>
        <h1>门户内容</h1>
        <p>首页、关于页与自定义页面的文案与结构；修改后自动保存，无需发版。</p>
      </div>
      <div class="editor-head-actions">
        <span class="sync-state" :class="`is-${syncTone}`">{{ syncLabel }}</span>
        <button class="workspace-button primary" :disabled="busy || meta.syncing" @click="saveNow">
          {{ busy ? '同步中…' : '立即同步' }}
        </button>
        <button
          class="workspace-button quiet"
          :class="{ 'is-confirming': confirmingReset }"
          :disabled="busy"
          @click="resetContent"
        >
          {{ confirmingReset ? '再次点击确认恢复' : '恢复默认内容' }}
        </button>
      </div>
    </header>

    <p v-if="meta.error" class="workspace-error" role="alert">同步失败：{{ meta.error }}</p>
    <p v-else-if="notice" class="editor-notice" role="status">{{ notice }}</p>

    <div class="editor-grid">
      <aside class="editor-pane pane-pages">
        <PageList
          :pages="pages"
          :selected-id="selectedId"
          @select="selectPage"
          @add="addPage"
          @remove="removePage"
          @move="movePage"
        />
      </aside>

      <section class="editor-pane pane-form" aria-label="结构与内容">
        <template v-if="selected">
          <div class="pane-head">
            <h2>{{ selected.title || '未命名页面' }}</h2>
            <span class="pane-path">{{ selected.path }}</span>
          </div>

          <div class="field-grid">
            <label class="field">
              <span>页面标题</span>
              <input v-model="selected.title" class="workspace-input" maxlength="64" />
            </label>
            <label class="field">
              <span>路由路径</span>
              <input v-model="selected.path" class="workspace-input" maxlength="64" />
              <small v-if="pathError" class="field-error" role="alert">{{ pathError }}</small>
            </label>
            <label class="field field-wide">
              <span>页面描述（用于 SEO 与列表摘要）</span>
              <input v-model="selected.description" class="workspace-input" maxlength="200" />
            </label>
            <label class="field field-inline">
              <input v-model="selected.nav" type="checkbox" />
              <span>在门户顶部导航中展示</span>
            </label>
          </div>

          <div class="section-divider"><span>页面区块</span></div>
          <SectionEditor :key="selected.id" :sections="selected.sections" />
        </template>
        <p v-else class="pane-empty">还没有选中页面。先从左侧选择，或新建一个页面。</p>

        <div class="section-divider"><span>站点信息</span></div>
        <div class="field-grid">
          <label class="field">
            <span>站点名称</span>
            <input v-model="site.name" class="workspace-input" maxlength="64" />
          </label>
          <label class="field">
            <span>一句话标语</span>
            <input v-model="site.tagline" class="workspace-input" maxlength="64" />
          </label>
          <label class="field field-wide">
            <span>站点描述</span>
            <input v-model="site.description" class="workspace-input" maxlength="200" />
          </label>
          <label class="field">
            <span>版本号</span>
            <input v-model="site.version" class="workspace-input" maxlength="32" />
          </label>
          <label class="field">
            <span>仓库地址</span>
            <input v-model="site.repositoryUrl" class="workspace-input" maxlength="200" />
          </label>
          <label class="field field-wide">
            <span>页脚文案</span>
            <input v-model="site.footerNote" class="workspace-input" maxlength="200" />
          </label>
        </div>
      </section>

      <aside class="editor-pane pane-preview">
        <PreviewPanel :page="selected" />
      </aside>
    </div>
  </div>
</template>
<style scoped>
.content-editor {
  display: flex;
  flex-direction: column;
  gap: var(--ws-gap-5);
}
.editor-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--ws-gap-5);
  flex-wrap: wrap;
}
.editor-head h1 {
  font-size: var(--ws-font-title);
  margin-bottom: var(--ws-gap-2);
}
.editor-head p {
  color: var(--ws-muted);
  font-size: var(--ws-font-control);
}
.editor-head-actions {
  display: flex;
  align-items: center;
  gap: var(--ws-gap-3);
  flex-wrap: wrap;
}
.sync-state {
  font-size: var(--ws-font-caption);
  color: var(--ws-muted);
}
.sync-state.is-ok {
  color: var(--yuna-success);
}
.sync-state.is-busy {
  color: var(--yuna-primary);
}
.sync-state.is-error {
  color: var(--yuna-danger, #d03050);
}
.editor-notice {
  color: var(--yuna-success);
  font-size: var(--ws-font-caption);
}
.is-confirming {
  color: var(--yuna-danger, #d03050);
}
.editor-grid {
  display: grid;
  grid-template-columns: 232px minmax(0, 1.15fr) minmax(0, 1fr);
  gap: var(--ws-gap-5);
  align-items: start;
}
.editor-pane {
  background: var(--ws-panel);
  border: 1px solid var(--ws-line);
  border-radius: var(--ws-radius-lg);
  padding: var(--ws-gap-5);
  min-width: 0;
}
.pane-preview {
  position: sticky;
  top: var(--ws-gap-4);
  max-height: calc(100dvh - var(--ws-header-height) - var(--ws-gap-10));
  display: flex;
  flex-direction: column;
}
.pane-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--ws-gap-3);
  margin-bottom: var(--ws-gap-4);
}
.pane-head h2 {
  font-size: var(--ws-font-body);
}
.pane-path {
  font-family: var(--yuna-font-mono, ui-monospace, SFMono-Regular, monospace);
  font-size: var(--ws-font-caption);
  color: var(--ws-muted);
}
.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ws-gap-4);
}
.field {
  display: grid;
  gap: var(--ws-gap-2);
  font-size: var(--ws-font-caption);
  color: var(--ws-muted);
  min-width: 0;
}
.field-wide {
  grid-column: 1 / -1;
}
.field-inline {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: var(--ws-gap-2);
  color: var(--ws-ink);
  font-size: var(--ws-font-control);
}
.field-error {
  color: var(--yuna-danger, #d03050);
}
.section-divider {
  display: flex;
  align-items: center;
  gap: var(--ws-gap-3);
  margin: var(--ws-gap-6) 0 var(--ws-gap-4);
  color: var(--ws-faint);
  font-size: var(--ws-font-caption);
}
.section-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--ws-line);
}
.pane-empty {
  color: var(--ws-muted);
  font-size: var(--ws-font-control);
}
@media (max-width: 1180px) {
  .editor-grid {
    grid-template-columns: 200px minmax(0, 1fr);
  }
  .pane-preview {
    grid-column: 1 / -1;
    position: static;
    max-height: none;
  }
}
@media (max-width: 760px) {
  .editor-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .field-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
