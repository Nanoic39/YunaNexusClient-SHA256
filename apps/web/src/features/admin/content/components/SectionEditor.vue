<script setup lang="ts">
import { ref } from 'vue'
import type {
  ContentElement,
  ContentElementType,
  ContentItem,
  ContentItemStatus,
  ContentSection,
} from '@yuna/core'
import {
  ELEMENT_TEMPLATES,
  createElement,
  createItem,
  createSection,
  moveWithin,
} from '../composables/useContentEditor'

/**
 * 区块 / 元素 / 条目三级编辑器。
 *
 * `sections` 是来自 `siteContent.state` 的深层响应式数组引用，本组件**就地修改**它：
 * 新增/删除/排序、字段编辑都直接作用于同一个对象，由 store 内部 watch 防抖同步到后端。
 * 因此这里没有 emit、没有接口调用、也没有本地副本。
 *
 * 分区默认折叠，只记录「当前展开的区块 / 元素」各一个 id，避免长页面一次铺满。
 */

const props = defineProps<{ sections: ContentSection[] }>()

const STATUS_OPTIONS: ReadonlyArray<{ value: ContentItemStatus; label: string }> = [
  { value: 'done', label: '已完成' },
  { value: 'doing', label: '进行中' },
  { value: 'todo', label: '待开发' },
]

/** 当前展开的区块 / 元素（单开，够用且不会让面板无限变长） */
const openSectionId = ref('')
const openElementId = ref('')
/** 每个区块「添加元素」下拉里选中的类型，未选择时回退 text */
const newElementType = ref<Record<string, ContentElementType>>({})

function isSectionOpen(id: string): boolean {
  return openSectionId.value === id
}

function toggleSection(id: string): void {
  openSectionId.value = openSectionId.value === id ? '' : id
}

function isElementOpen(id: string): boolean {
  return openElementId.value === id
}

function toggleElement(id: string): void {
  openElementId.value = openElementId.value === id ? '' : id
}

/** 元素类型的中文标签，与用户端渲染语义一致 */
function typeLabel(type: ContentElementType): string {
  return ELEMENT_TEMPLATES.find((template) => template.value === type)?.label ?? type
}

/** 只有 hero / text 消费元素级正文，其余类型的正文在条目上 */
function hasBodyText(type: ContentElementType): boolean {
  return type === 'hero' || type === 'text'
}

/** timeline / cards / list 都用 item.status 表达进度 */
function hasItemStatus(type: ContentElementType): boolean {
  return type === 'timeline' || type === 'cards' || type === 'list'
}

/** cards / list 消费 item.tags */
function hasItemTags(type: ContentElementType): boolean {
  return type === 'cards' || type === 'list'
}

// ------------------------------ 区块 ------------------------------

function addSection(): void {
  const section = createSection()
  props.sections.push(section)
  openSectionId.value = section.id
}

function removeSection(index: number): void {
  const [removed] = props.sections.splice(index, 1)
  if (removed && openSectionId.value === removed.id) openSectionId.value = ''
}

function moveSection(index: number, delta: number): void {
  moveWithin(props.sections, index, delta)
}

// ------------------------------ 元素 ------------------------------

function elementTypeOf(sectionId: string): ContentElementType {
  return newElementType.value[sectionId] ?? 'text'
}

function changeElementType(sectionId: string, event: Event): void {
  const value = (event.target as HTMLSelectElement).value as ContentElementType
  newElementType.value[sectionId] = value
}

function addElement(section: ContentSection): void {
  const element = createElement(elementTypeOf(section.id))
  section.elements.push(element)
  openElementId.value = element.id
}

function removeElement(section: ContentSection, index: number): void {
  const [removed] = section.elements.splice(index, 1)
  if (removed && openElementId.value === removed.id) openElementId.value = ''
}

function moveElement(section: ContentSection, index: number, delta: number): void {
  moveWithin(section.elements, index, delta)
}

/** 状态轮询间隔：留空回退默认 30 秒，非法值清空，最小钳到 5 秒 */
function applyInterval(element: ContentElement, event: Event): void {
  const input = event.target as HTMLInputElement
  const raw = input.value.trim()
  const parsed = raw === '' ? Number.NaN : Number(raw)
  if (!Number.isFinite(parsed)) {
    element.statusIntervalSeconds = undefined
    input.value = ''
    return
  }
  const next = Math.max(5, Math.round(parsed))
  element.statusIntervalSeconds = next
  input.value = String(next)
}

// ------------------------------ 条目 ------------------------------

function addItem(element: ContentElement): void {
  element.items.push(createItem())
}

function removeItem(element: ContentElement, index: number): void {
  element.items.splice(index, 1)
}

function moveItem(element: ContentElement, index: number, delta: number): void {
  moveWithin(element.items, index, delta)
}

function statusValue(item: ContentItem): string {
  return item.status ?? ''
}

function applyStatus(item: ContentItem, event: Event): void {
  const value = (event.target as HTMLSelectElement).value
  item.status = value === 'done' || value === 'doing' || value === 'todo' ? value : undefined
}

/** 标签单行输入：逗号分隔，写入时去空去重，读回时用 `, ` 拼接 */
function applyTags(item: ContentItem, event: Event): void {
  const input = event.target as HTMLInputElement
  const unique = Array.from(
    new Set(
      input.value
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0),
    ),
  )
  item.tags = unique.length ? unique : undefined
  input.value = unique.join(', ')
}
</script>

<template>
  <div class="section-editor">
    <ol v-if="sections.length" class="sections">
      <li v-for="(section, sectionIndex) in sections" :key="section.id" class="section">
        <div class="section__head">
          <button
            type="button"
            class="toggle"
            :aria-expanded="isSectionOpen(section.id)"
            :aria-controls="`section-body-${section.id}`"
            @click="toggleSection(section.id)"
          >
            <span class="caret" :class="{ 'is-open': isSectionOpen(section.id) }" aria-hidden="true"
              >▸</span
            >
            <span class="serial">{{ sectionIndex + 1 }}</span>
            <span class="name">{{ section.title || '未命名区块' }}</span>
            <span class="meta">{{ section.elements.length }} 个元素</span>
          </button>
          <div class="row-actions">
            <button
              type="button"
              class="workspace-button quiet"
              :disabled="sectionIndex === 0"
              aria-label="区块上移"
              @click="moveSection(sectionIndex, -1)"
            >
              上移
            </button>
            <button
              type="button"
              class="workspace-button quiet"
              :disabled="sectionIndex === sections.length - 1"
              aria-label="区块下移"
              @click="moveSection(sectionIndex, 1)"
            >
              下移
            </button>
            <button
              type="button"
              class="workspace-button quiet danger"
              aria-label="删除区块"
              @click="removeSection(sectionIndex)"
            >
              删除
            </button>
          </div>
        </div>

        <div
          v-if="isSectionOpen(section.id)"
          :id="`section-body-${section.id}`"
          class="section__body"
        >
          <div class="fields">
            <div class="field">
              <label class="field__label" :for="`section-title-${section.id}`">区块标题</label>
              <input
                :id="`section-title-${section.id}`"
                v-model="section.title"
                class="workspace-input"
                placeholder="区块标题"
              />
            </div>
            <div class="field">
              <label class="field__label" :for="`section-desc-${section.id}`">区块说明</label>
              <textarea
                :id="`section-desc-${section.id}`"
                v-model="section.description"
                class="workspace-input"
                rows="2"
                placeholder="可留空"
              />
            </div>
          </div>

          <p v-if="!section.elements.length" class="hint">这个区块还没有元素。</p>

          <div v-for="(element, elementIndex) in section.elements" :key="element.id" class="element">
            <div class="element__head">
              <button
                type="button"
                class="toggle"
                :aria-expanded="isElementOpen(element.id)"
                :aria-controls="`element-body-${element.id}`"
                @click="toggleElement(element.id)"
              >
                <span
                  class="caret"
                  :class="{ 'is-open': isElementOpen(element.id) }"
                  aria-hidden="true"
                  >▸</span
                >
                <span class="type">{{ typeLabel(element.type) }}</span>
                <span class="name">{{ element.title || typeLabel(element.type) }}</span>
                <span class="meta">{{
                  element.type === 'divider' ? '无条目' : `${element.items.length} 个条目`
                }}</span>
              </button>
              <div class="row-actions">
                <button
                  type="button"
                  class="workspace-button quiet"
                  :disabled="elementIndex === 0"
                  aria-label="元素上移"
                  @click="moveElement(section, elementIndex, -1)"
                >
                  上移
                </button>
                <button
                  type="button"
                  class="workspace-button quiet"
                  :disabled="elementIndex === section.elements.length - 1"
                  aria-label="元素下移"
                  @click="moveElement(section, elementIndex, 1)"
                >
                  下移
                </button>
                <button
                  type="button"
                  class="workspace-button quiet danger"
                  aria-label="删除元素"
                  @click="removeElement(section, elementIndex)"
                >
                  删除
                </button>
              </div>
            </div>

            <div
              v-if="isElementOpen(element.id)"
              :id="`element-body-${element.id}`"
              class="element__body"
            >
              <div v-if="element.type !== 'divider'" class="fields">
                <div class="field">
                  <label class="field__label" :for="`element-title-${element.id}`">元素标题</label>
                  <input
                    :id="`element-title-${element.id}`"
                    v-model="element.title"
                    class="workspace-input"
                    placeholder="可留空"
                  />
                </div>
                <div v-if="hasBodyText(element.type)" class="field field--wide">
                  <label class="field__label" :for="`element-text-${element.id}`">{{
                    element.type === 'hero' ? '主视觉说明（必填）' : '正文（必填）'
                  }}</label>
                  <textarea
                    :id="`element-text-${element.id}`"
                    v-model="element.text"
                    class="workspace-input"
                    rows="3"
                    placeholder="用户端直接展示这段文字"
                  />
                </div>
              </div>

              <div v-if="element.type === 'services'" class="fields">
                <div class="field field--wide">
                  <label class="field__label" :for="`element-status-${element.id}`"
                    >聚合状态接口</label
                  >
                  <input
                    :id="`element-status-${element.id}`"
                    v-model="element.statusUrl"
                    class="workspace-input"
                    inputmode="url"
                    placeholder="https://example.com/api/status，留空则用条目的独立接口"
                  />
                </div>
                <div class="field field--narrow">
                  <label class="field__label" :for="`element-interval-${element.id}`"
                    >轮询间隔（秒，最小 5）</label
                  >
                  <input
                    :id="`element-interval-${element.id}`"
                    type="number"
                    min="5"
                    step="5"
                    class="workspace-input"
                    :value="element.statusIntervalSeconds ?? ''"
                    placeholder="默认 30"
                    @change="applyInterval(element, $event)"
                  />
                </div>
              </div>

              <p v-if="element.type === 'divider'" class="hint">
                分隔线只做视觉分隔，不包含标题与条目。
              </p>

              <template v-else>
                <p v-if="!element.items.length" class="hint">还没有条目。</p>

                <div v-if="element.items.length" class="items">
                  <div v-for="(item, itemIndex) in element.items" :key="item.id" class="item">
                    <div class="item__head">
                      <span class="meta">条目 {{ itemIndex + 1 }}</span>
                      <div class="row-actions">
                        <button
                          type="button"
                          class="workspace-button quiet"
                          :disabled="itemIndex === 0"
                          aria-label="条目上移"
                          @click="moveItem(element, itemIndex, -1)"
                        >
                          上移
                        </button>
                        <button
                          type="button"
                          class="workspace-button quiet"
                          :disabled="itemIndex === element.items.length - 1"
                          aria-label="条目下移"
                          @click="moveItem(element, itemIndex, 1)"
                        >
                          下移
                        </button>
                        <button
                          type="button"
                          class="workspace-button quiet danger"
                          aria-label="删除条目"
                          @click="removeItem(element, itemIndex)"
                        >
                          删除
                        </button>
                      </div>
                    </div>

                    <div class="fields">
                      <div class="field">
                        <label class="field__label" :for="`item-title-${item.id}`">{{
                          element.type === 'metrics' ? '指标名称' : '条目标题'
                        }}</label>
                        <input
                          :id="`item-title-${item.id}`"
                          v-model="item.title"
                          class="workspace-input"
                          placeholder="条目标题"
                        />
                      </div>

                      <template v-if="element.type === 'metrics'">
                        <div class="field field--narrow">
                          <label class="field__label" :for="`item-value-${item.id}`">数值</label>
                          <input
                            :id="`item-value-${item.id}`"
                            v-model="item.value"
                            class="workspace-input"
                            placeholder="如 99.9"
                          />
                        </div>
                        <div class="field field--narrow">
                          <label class="field__label" :for="`item-unit-${item.id}`">单位</label>
                          <input
                            :id="`item-unit-${item.id}`"
                            v-model="item.unit"
                            class="workspace-input"
                            placeholder="如 %、个、ms"
                          />
                        </div>
                      </template>

                      <div v-if="hasItemStatus(element.type)" class="field field--narrow">
                        <label class="field__label" :for="`item-status-${item.id}`">状态</label>
                        <select
                          :id="`item-status-${item.id}`"
                          class="workspace-input"
                          :value="statusValue(item)"
                          @change="applyStatus(item, $event)"
                        >
                          <option value="">未设置</option>
                          <option v-for="option in STATUS_OPTIONS" :key="option.value" :value="option.value">
                            {{ option.label }}
                          </option>
                        </select>
                      </div>

                      <div class="field field--wide">
                        <label class="field__label" :for="`item-text-${item.id}`">说明</label>
                        <textarea
                          :id="`item-text-${item.id}`"
                          v-model="item.text"
                          class="workspace-input"
                          rows="2"
                          placeholder="可留空"
                        />
                      </div>

                      <div v-if="hasItemTags(element.type)" class="field field--wide">
                        <label class="field__label" :for="`item-tags-${item.id}`"
                          >标签（逗号分隔）</label
                        >
                        <input
                          :id="`item-tags-${item.id}`"
                          class="workspace-input"
                          :value="item.tags?.join(', ') ?? ''"
                          placeholder="如：规划, 安全"
                          @change="applyTags(item, $event)"
                        />
                      </div>

                      <div v-if="element.type === 'services'" class="field field--wide">
                        <label class="field__label" :for="`item-status-url-${item.id}`"
                          >独立状态接口</label
                        >
                        <input
                          :id="`item-status-url-${item.id}`"
                          v-model="item.statusUrl"
                          class="workspace-input"
                          inputmode="url"
                          placeholder="留空则沿用元素聚合接口或静态状态"
                        />
                      </div>

                      <div class="field">
                        <label class="field__label" :for="`item-link-${item.id}`">跳转链接</label>
                        <input
                          :id="`item-link-${item.id}`"
                          v-model="item.link"
                          class="workspace-input"
                          placeholder="/about 或 https://"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div class="add-row">
                  <button type="button" class="workspace-button quiet" @click="addItem(element)">
                    添加条目
                  </button>
                </div>
              </template>
            </div>
          </div>

          <div class="add-row">
            <select
              class="workspace-input add-row__select"
              :value="elementTypeOf(section.id)"
              aria-label="新元素类型"
              @change="changeElementType(section.id, $event)"
            >
              <option v-for="template in ELEMENT_TEMPLATES" :key="template.value" :value="template.value">
                {{ template.label }}
              </option>
            </select>
            <button type="button" class="workspace-button" @click="addElement(section)">
              添加元素
            </button>
          </div>
        </div>
      </li>
    </ol>

    <p v-else class="hint">还没有区块，先添加一个区块再往里加元素。</p>

    <div class="add-row add-row--footer">
      <button type="button" class="workspace-button primary" @click="addSection">添加区块</button>
    </div>
  </div>
</template>

<style scoped>
.section-editor {
  display: flex;
  flex-direction: column;
  gap: var(--ws-gap-3);
  min-width: 0;
}

.sections {
  display: flex;
  flex-direction: column;
  gap: var(--ws-gap-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

/* ------------------------------- 区块 ------------------------------- */

.section {
  min-width: 0;
  background: var(--ws-surface);
  border: 1px solid var(--ws-line);
  border-radius: var(--ws-radius-lg);
}

.section__head,
.element__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ws-gap-2);
  padding: var(--ws-gap-2) var(--ws-gap-3);
}

.section__body {
  display: flex;
  flex-direction: column;
  gap: var(--ws-gap-3);
  padding: var(--ws-gap-3);
  border-top: 1px solid var(--ws-line);
}

.toggle {
  display: flex;
  flex: 1 1 220px;
  align-items: center;
  gap: var(--ws-gap-2);
  min-width: 0;
  padding: var(--ws-gap-1) 0;
  border: 0;
  background: transparent;
  color: var(--ws-ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
  border-radius: var(--ws-radius);
}

.caret {
  flex: none;
  width: 10px;
  color: var(--ws-faint);
  font-size: 10px;
  transition: transform 0.15s ease;
}

.caret.is-open {
  transform: rotate(90deg);
}

.serial {
  display: grid;
  flex: none;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: var(--yuna-radius-pill);
  background: var(--ws-soft);
  color: var(--ws-muted);
  font-size: var(--ws-font-caption);
  font-variant-numeric: tabular-nums;
}

.type {
  flex: none;
  padding: 0 var(--ws-gap-2);
  color: var(--ws-muted);
  font-size: var(--ws-font-caption);
  line-height: 20px;
  border: 1px solid var(--ws-line);
  border-radius: var(--yuna-radius-pill);
}

.name {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  font-size: var(--ws-font-control);
}

.meta {
  flex: none;
  color: var(--ws-muted);
  font-size: var(--ws-font-caption);
  font-variant-numeric: tabular-nums;
}

.row-actions {
  display: flex;
  flex: none;
  gap: var(--ws-gap-1);
  margin-left: auto;
}

.row-actions .workspace-button {
  height: 26px;
  padding: 0 var(--ws-gap-2);
  font-size: var(--ws-font-caption);
  font-weight: 400;
}

/* ------------------------------- 元素 ------------------------------- */

.element {
  min-width: 0;
  background: var(--ws-canvas);
  border: 1px solid var(--ws-line);
  border-radius: var(--ws-radius);
}

.element__body {
  display: flex;
  flex-direction: column;
  gap: var(--ws-gap-3);
  padding: var(--ws-gap-3);
  border-top: 1px solid var(--ws-line);
}

/* ------------------------------- 条目 ------------------------------- */

.items {
  display: flex;
  flex-direction: column;
  gap: var(--ws-gap-2);
}

.item {
  min-width: 0;
  padding: var(--ws-gap-3);
  background: var(--ws-surface);
  border: 1px solid var(--ws-line);
  border-radius: var(--ws-radius);
}

.item__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ws-gap-2);
  margin-bottom: var(--ws-gap-2);
}

/* ------------------------------- 字段 ------------------------------- */

.fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--ws-gap-2) var(--ws-gap-3);
  min-width: 0;
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--ws-gap-1);
  min-width: 0;
}

.field--wide {
  grid-column: 1 / -1;
}

.field--narrow {
  max-width: 200px;
}

.field__label {
  color: var(--ws-muted);
  font-size: var(--ws-font-caption);
  line-height: 1.4;
}

/* textarea 需要多行高度，覆盖 .workspace-input 的固定高度 */
textarea.workspace-input {
  height: auto;
  min-height: 56px;
  padding: var(--ws-gap-2) var(--ws-gap-3);
  line-height: 1.6;
  resize: vertical;
}

select.workspace-input {
  cursor: pointer;
}

.add-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ws-gap-2);
}

.add-row__select {
  width: auto;
  max-width: 220px;
  flex: 1 1 160px;
}

.add-row--footer {
  padding-top: var(--ws-gap-1);
}

.hint {
  margin: 0;
  color: var(--ws-muted);
  font-size: var(--ws-font-caption);
  line-height: 1.6;
  overflow-wrap: anywhere;
}

button:focus-visible,
select:focus-visible {
  outline: var(--yuna-focus-ring);
  outline-offset: 2px;
}

@media (max-width: 760px) {
  .fields {
    grid-template-columns: minmax(0, 1fr);
  }

  .field--narrow {
    max-width: none;
  }

  .toggle {
    flex-basis: 100%;
  }

  .row-actions {
    margin-left: 0;
  }

  .add-row__select {
    max-width: none;
  }
}
</style>
