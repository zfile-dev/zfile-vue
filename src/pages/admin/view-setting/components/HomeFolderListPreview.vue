<template>
  <div class="w-full min-w-0">
    <div
      :class="{
        'zf-browse-preview-frame': browse,
        'rounded-zf-md border border-border shadow-zf-card': !browse,
        'zf-browse-preview-frame--mobile': browse && mobile,
        'zf-browse-preview-frame--center': browse && layout === 'center',
        'zf-browse-preview-frame--card': browse && layout === 'card',
        'zf-favorite-preview--highlight': showFavorite && highlightFavorite,
        'zf-browse-preview-frame--tree-open': mobileTreeOpen,
      }"
      class="relative w-full overflow-hidden bg-surface text-xs text-regular"
      data-preview-branch-boundary
    >
      <BrowsePreviewHeader
        v-if="browse"
        :mobile="mobile"
        :single="singleHeader"
        :show-favorite="showFavorite"
        :highlight-favorite="highlightFavorite"
        :inert="mobileTreeOpen"
      />
      <div v-else class="flex items-center gap-2 border-b border-border-light px-3 py-2 sm:px-4">
        <img :src="zfileLogo" alt="" class="h-5 w-5 shrink-0" />
        <span class="font-semibold text-primary">ZFile</span>
        <span class="mx-1 h-3 w-px bg-border" />
        <span>首页</span>
        <template v-if="!showStorageList">
          <i-heroicons-chevron-right class="h-3 w-3 text-secondary" />本地存储
        </template>
      </div>

      <ul
        v-if="!browse"
        data-preview-target="home"
        class="divide-y divide-border-light px-3"
        aria-label="首页预览条目"
      >
        <li v-for="entry in homeEntries" :key="entry.name" class="flex min-h-9 items-center gap-2">
          <FileTypeIcon :name="'file-type-' + getFileIconName(entry)" class="size-4 shrink-0" />
          {{ entry.name }}
          <i-heroicons-lock-closed
            v-if="entry.encrypted && config.showFolderPasswordBadge"
            aria-label="此文件夹需要密码"
            class="size-4 shrink-0 text-warning"
          />
        </li>
      </ul>

      <div v-else class="zf-browse-preview__lane" :inert="mobileTreeOpen">
        <div class="flex">
          <BrowsePreviewTree
            v-if="config.fileTreeEnabled && !mobile && desktopTreeOpen"
            ref="treePanel"
            :mobile="false"
            @close="closeTree"
          />

          <div class="min-w-0 flex-1">
            <div
              data-preview-fallback="tree"
              class="zf-browse-preview__summary flex min-h-14 items-center gap-2 py-2"
            >
              <button
                v-if="config.fileTreeEnabled && (mobile || !desktopTreeOpen)"
                ref="treeButton"
                type="button"
                class="inline-flex shrink-0 items-center gap-1 rounded-zf-md border border-border-light px-2 py-1 text-xs hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                data-preview-target="tree"
                :aria-controls="mobile && mobileTreeOpen ? treeId : undefined"
                :aria-expanded="mobile ? mobileTreeOpen : desktopTreeOpen"
                :aria-haspopup="mobile ? 'dialog' : undefined"
                aria-label="展开目录树"
                @click="openTree"
              >
                <i-lucide-panel-left-open
                  class="size-3.5"
                  data-preview-anchor="horizontal"
                  aria-hidden="true"
                />
                目录
              </button>
              <div
                class="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 whitespace-nowrap tabular-nums text-secondary"
              >
                <span
                  >{{ selection.size ? '已选' : '全部' }}
                  <b class="font-medium text-primary">{{ summaryTotal }}</b></span
                >
                <span
                  class="flex items-center gap-1.5 border-l border-border-light pl-2"
                  :aria-label="`${fileCount} 个文件，${folderCount} 个文件夹`"
                >
                  <FileTypeIcon name="file-type-file" class="size-3.5" aria-hidden="true" />{{
                    fileCount
                  }}
                  <FileTypeIcon name="file-type-folder" class="size-3.5" aria-hidden="true" />{{
                    folderCount
                  }}
                </span>
              </div>
              <span
                class="zf-browse-preview__view-switcher ml-auto inline-flex shrink-0 items-center gap-0.5 rounded-zf-md border p-0.5"
                role="img"
                aria-label="文件视图：列表、网格、画廊"
              >
                <i-heroicons-list-bullet
                  class="zf-browse-preview__view-current size-6 rounded-zf-sm p-1"
                  aria-hidden="true"
                />
                <GridIcon class="size-6 p-1 text-secondary" aria-hidden="true" />
                <i-heroicons-photo class="size-6 p-1 text-secondary" aria-hidden="true" />
              </span>
            </div>
            <div class="relative">
              <div role="table" aria-label="示例文件列表" :aria-rowcount="loadedCount + 1">
                <div
                  role="row"
                  data-preview-target="sort"
                  class="zf-browse-preview__columns border-y border-border-light bg-zf-tile"
                >
                  <div role="columnheader" class="flex justify-center">
                    <el-checkbox
                      size="small"
                      :model-value="allSelected"
                      :indeterminate="selection.size > 0 && !allSelected"
                      aria-label="全选已加载的文件"
                      @change="selectAll"
                    />
                  </div>
                  <div
                    v-for="column in visibleColumns"
                    :key="column.field"
                    :class="{ 'zf-browse-preview__metadata': column.field !== 'name' }"
                    role="columnheader"
                    :aria-sort="
                      column.field === sort.field
                        ? sort.descending
                          ? 'descending'
                          : 'ascending'
                        : undefined
                    "
                  >
                    <button
                      type="button"
                      class="zf-browse-preview__sort"
                      @click="sortBy(column.field)"
                    >
                      <component :is="column.icon" class="size-3.5 shrink-0" aria-hidden="true" />
                      {{ column.label }}
                      <span
                        class="inline-flex shrink-0 flex-col items-center text-placeholder"
                        :data-preview-anchor="column.field === 'size' ? 'horizontal' : undefined"
                        aria-hidden="true"
                      >
                        <i-mdi-menu-up
                          class="-mb-1 size-3"
                          :class="{ 'text-zp': column.field === sort.field && !sort.descending }"
                        />
                        <i-mdi-menu-down
                          class="size-3"
                          :class="{ 'text-zp': column.field === sort.field && sort.descending }"
                        />
                      </span>
                    </button>
                  </div>
                </div>
                <div
                  :id="viewportId"
                  v-bind="containerProps"
                  class="overscroll-contain"
                  :style="{ maxHeight: viewportRows * rowHeight + 'px' }"
                  tabindex="0"
                  data-preview-viewport
                  aria-label="滚动浏览示例文件"
                >
                  <div role="rowgroup" v-bind="wrapperProps">
                    <BrowsePreviewRow
                      v-for="{ data: entry, index } in list"
                      :key="entry.name"
                      :entry="entry"
                      :mobile="mobile"
                      :selected="selection.has(entry.name)"
                      :favorited="favoriteNames.has(entry.name)"
                      :show-favorite="showFavorite"
                      :show-lock="config.showFolderPasswordBadge"
                      :show-menu="config.mobileActionMode !== 'toolbar'"
                      :aria-rowindex="index + 2"
                      class="zf-browse-preview__columns border-b border-border-light"
                      :style="{ height: rowHeight + 'px' }"
                      @select="toggleSelection(entry.name)"
                      @favorite="toggleFavorite(entry.name)"
                    />
                  </div>
                  <div v-if="hasMore" class="my-2 text-center">
                    <el-tooltip
                      placement="top"
                      :content="`共 ${browseFiles.length} 个文件，已加载 ${loadedCount} 个，点击再加载 ${batchSize} 个`"
                    >
                      <el-button
                        ref="loadButton"
                        type="primary"
                        size="small"
                        :disabled="!batchSize"
                        @click="loadMore"
                        >加载更多</el-button
                      >
                    </el-tooltip>
                  </div>
                </div>
              </div>
              <el-backtop
                class="zf-browse-preview__backtop"
                :target="'#' + viewportId"
                :bottom="8"
                :right="8"
                @click="focusViewport"
              >
                <button
                  type="button"
                  class="flex size-full items-center justify-center rounded-full focus-visible:outline-zp"
                  aria-label="回到顶部"
                  title="回到顶部"
                >
                  <i-heroicons-arrow-up class="size-4" aria-hidden="true" />
                </button>
              </el-backtop>
            </div>
          </div>
        </div>
      </div>
      <div
        v-if="mobileTreeOpen"
        :id="treeId"
        class="absolute inset-0 z-20"
        role="dialog"
        aria-label="目录树"
        @keydown.esc.stop.prevent="closeTree"
      >
        <div class="absolute inset-0 bg-black/25" aria-hidden="true" @click="closeTree" />
        <BrowsePreviewTree ref="treePanel" mobile @close="closeTree" />
      </div>
    </div>
    <div
      v-if="browse"
      class="mt-3 grid gap-2 rounded-zf-md border border-border-dark bg-surface px-3 py-2.5"
      :class="{ 'mx-auto max-w-sm': mobile }"
      :inert="mobileTreeOpen"
    >
      <div
        class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-3 text-xs text-secondary"
      >
        <span data-preview-target="batch" role="status"
          >预览进度 · 已加载 {{ loadedCount }} / {{ browseFiles.length }} 项</span
        >
        <el-button v-if="canJumpToLoadMore" link type="primary" size="small" @click="jumpToLoadMore"
          >跳到加载更多</el-button
        >
      </div>
      <slot name="batch" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useVirtualList } from '@vueuse/core'
import type { ButtonInstance } from 'element-plus'
import CalendarDaysIcon from '~icons/heroicons/calendar-days'
import CircleStackIcon from '~icons/heroicons/circle-stack'
import DocumentTextIcon from '~icons/heroicons/document-text'
import GridIcon from '~icons/heroicons/squares-2x2'
import zfileLogo from '~/assets/icons/zfile-basic.svg'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import type { ViewConfigVO } from '~/types/admin-setting'
import { getFileIconName } from '~/utils'
import BrowsePreviewHeader from './BrowsePreviewHeader.vue'
import BrowsePreviewRow from './BrowsePreviewRow.vue'
import BrowsePreviewTree from './BrowsePreviewTree.vue'
import {
  browseFiles,
  homeFiles,
  sortPreviewFiles,
  type PreviewSortField,
} from '../view-preview-files'

const props = defineProps<{
  showStorageList: boolean
  browse: boolean
  layout: 'full' | 'center' | 'card'
  mobile: boolean
  singleHeader: boolean
  config: ViewConfigVO
  showFavorite: boolean
  highlightFavorite: boolean
}>()

const desktopTreeOpen = ref(true)
const mobileTreeOpen = ref(false)
const treeId = 'preview-tree-' + useId()
const treeButton = useTemplateRef('treeButton')
const treePanel = useTemplateRef('treePanel')
watch([() => props.mobile, () => props.config.fileTreeEnabled], () => {
  mobileTreeOpen.value = false
})
async function openTree() {
  if (props.mobile) mobileTreeOpen.value = true
  else desktopTreeOpen.value = true
  await nextTick()
  treePanel.value?.focusClose()
}
async function closeTree() {
  if (props.mobile) mobileTreeOpen.value = false
  else desktopTreeOpen.value = false
  await nextTick()
  treeButton.value?.focus({ preventScroll: true })
}

const columns = [
  { field: 'name', label: '文件名', icon: DocumentTextIcon },
  { field: 'time', label: '修改时间', icon: CalendarDaysIcon },
  { field: 'size', label: '大小', icon: CircleStackIcon },
] as const
const visibleColumns = computed(() => (props.mobile ? columns.slice(0, 1) : columns))
const defaultSort = computed(() => {
  const field =
    columns.find((column) => column.field === props.config.defaultSortField)?.field ?? 'name'
  return { field, descending: props.config.defaultSortOrder === 'desc' }
})
const localSort = ref<{ field: PreviewSortField; descending: boolean }>()
const sort = computed(() => localSort.value ?? defaultSort.value)
watch(defaultSort, () => {
  localSort.value = undefined
})
function sortBy(field: PreviewSortField) {
  localSort.value = { field, descending: sort.value.field === field && !sort.value.descending }
}
const sortedFiles = computed(() =>
  sortPreviewFiles(
    props.browse ? browseFiles : homeFiles,
    sort.value.field,
    sort.value.descending,
    props.config.folderFirst
  )
)
const favoriteNames = ref(new Set<string>())
watch(
  () => props.showFavorite,
  (enabled) => {
    if (!enabled) return
    const sample = sortedFiles.value.find((entry) => entry.type === 'FILE')
    favoriteNames.value = new Set(sample ? [sample.name] : [])
  },
  { immediate: true }
)
function toggleFavorite(name: string) {
  if (!favoriteNames.value.delete(name)) favoriteNames.value.add(name)
}
const storages = ['本地存储', '对象存储', 'WebDAV'].map((name) => ({
  name,
  type: 'ROOT',
  encrypted: false,
}))
const initialCount = computed(() => {
  const total = sortedFiles.value.length
  const limit = props.config.maxShowSize
  return limit > 0 ? Math.min(total, Math.floor(limit)) : total
})
const homeEntries = computed(() =>
  props.showStorageList ? storages : sortedFiles.value.slice(0, initialCount.value)
)
const batchSize = computed(() => Math.max(0, Math.floor(props.config.loadMoreSize) || 0))
const appended = ref(0)
const loadedCount = computed(() =>
  Math.min(sortedFiles.value.length, initialCount.value + appended.value)
)
const hasMore = computed(() => props.browse && loadedCount.value < sortedFiles.value.length)
const rowHeight = computed(() =>
  props.mobile
    ? 64
    : props.config.tableSize === 'small'
      ? 40
      : props.config.tableSize === 'large'
        ? 54
        : 46
)
const viewportRows = computed(() => (props.mobile ? 4 : 5))
const canJumpToLoadMore = computed(() => hasMore.value && loadedCount.value >= viewportRows.value)
const loadedFiles = computed(() =>
  props.browse ? sortedFiles.value.slice(0, loadedCount.value) : []
)
const { list, containerProps, wrapperProps, scrollTo } = useVirtualList(loadedFiles, {
  itemHeight: () => rowHeight.value,
})
const selection = reactive(new Set<string>())
const allSelected = computed(
  () => Boolean(loadedFiles.value.length) && selection.size === loadedFiles.value.length
)
const summaryFiles = computed(() =>
  selection.size
    ? sortedFiles.value.filter((entry) => selection.has(entry.name))
    : sortedFiles.value
)
const summaryTotal = computed(() => summaryFiles.value.length)
const folderCount = computed(
  () => summaryFiles.value.filter((entry) => entry.type === 'FOLDER').length
)
const fileCount = computed(() => summaryTotal.value - folderCount.value)
function toggleSelection(name: string) {
  if (!selection.delete(name)) selection.add(name)
}
function selectAll(checked: boolean | string | number) {
  selection.clear()
  if (checked === true) loadedFiles.value.forEach((entry) => selection.add(entry.name))
}
watch([sortedFiles, initialCount], () => {
  appended.value = 0
  selection.clear()
  scrollTo(0)
})
const viewportId = 'file-preview-' + useId()
function focusViewport() {
  const viewport = containerProps.ref.value
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) scrollTo(0)
  viewport?.focus({ preventScroll: true })
}
const loadButton = useTemplateRef<ButtonInstance>('loadButton')
function jumpToLoadMore() {
  const viewport = containerProps.ref.value
  if (viewport) viewport.scrollTop = viewport.scrollHeight
  loadButton.value?.ref?.focus({ preventScroll: true })
}
function loadMore() {
  appended.value += Math.min(batchSize.value, sortedFiles.value.length - loadedCount.value)
}
</script>

<style scoped>
.zf-browse-preview-frame {
  @apply rounded-zf-md border border-zf-edge shadow-zf-frame;
  container: file-preview / inline-size;
  --preview-gutter: 0.75rem;
}
.zf-browse-preview-frame--mobile {
  @apply mx-auto max-w-sm rounded-none border-0 shadow-none outline outline-1 outline-border-light;
}
.zf-browse-preview-frame--center > .zf-browse-preview__lane {
  @apply mx-auto w-4/5;
}
.zf-browse-preview-frame--mobile.zf-browse-preview-frame--center > .zf-browse-preview__lane {
  width: 87.5%;
  --preview-gutter: 0.5rem;
}
.zf-browse-preview-frame--card {
  @apply bg-page shadow-zf-frame;
}
.zf-browse-preview-frame--card > .zf-browse-preview__lane {
  @apply mx-auto my-3 w-11/12 overflow-hidden rounded-zf-lg border border-border-light bg-surface shadow-zf-card;
}
.zf-browse-preview-frame--mobile.zf-browse-preview-frame--card > .zf-browse-preview__lane {
  @apply my-4;
}
.zf-browse-preview__backtop.el-backtop {
  @apply absolute size-8;
}
.zf-browse-preview__summary,
.zf-browse-preview__columns {
  padding-inline: var(--preview-gutter);
}
.zf-browse-preview-frame--mobile .zf-browse-preview__summary {
  @apply min-h-16;
}
.zf-browse-preview__view-switcher {
  background: var(--zf-segment-track-bg);
  border-color: var(--zf-segment-track-border);
}
.zf-browse-preview__view-current {
  background: var(--zf-segment-thumb-bg);
  box-shadow: var(--zf-segment-thumb-shadow);
}
.zf-browse-preview__columns {
  @apply grid items-center gap-2 tabular-nums;
  grid-template-columns: 1.25rem minmax(0, 1fr) 8rem 4.75rem;
}
@container file-preview (min-width: 35.01rem) {
  :is(.zf-browse-preview-frame--center, .zf-browse-preview-frame--card)
    .zf-browse-preview__columns {
    grid-template-columns: 1.25rem minmax(0, 1fr) minmax(0, 30%) minmax(4rem, 18%);
  }
}
.zf-browse-preview__sort {
  @apply inline-flex max-w-full items-center gap-1 whitespace-nowrap py-1.5 font-medium text-regular focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp;
}
.zf-browse-preview__columns > .zf-browse-preview__metadata:last-child {
  @apply text-right;
}
.zf-browse-preview-frame--mobile .zf-browse-preview__columns {
  grid-template-columns: 1.25rem minmax(0, 1fr);
}
@container file-preview (max-width: 35rem) {
  .zf-browse-preview__columns {
    grid-template-columns: 1.25rem minmax(0, 1fr);
  }
  .zf-browse-preview__metadata {
    display: none;
  }
}
</style>
