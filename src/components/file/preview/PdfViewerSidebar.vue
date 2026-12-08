<template>
  <aside ref="sidebarRef" class="zf-pdf-sidebar" aria-label="PDF 导航" @keydown.stop="onKeydown">
    <div class="flex h-12 shrink-0 items-center justify-between px-4">
      <span class="text-sm font-semibold text-primary">文档导航</span>
      <button
        ref="closeRef"
        type="button"
        class="zf-icon-btn zf-icon-btn--sm"
        aria-label="收起文档导航"
        @click="emit('close')"
      >
        <i-lucide-panel-left-close class="h-4 w-4" />
      </button>
    </div>
    <div class="shrink-0 px-3 pb-3">
      <ZFilterSegment
        v-model="tab"
        class="zf-pdf-sidebar__tabs"
        :options="tabs"
        :responsive="false"
        block
        aria-label="文档导航方式"
      />
    </div>
    <div
      v-if="tab === 'thumbnails'"
      ref="thumbnailsRef"
      class="zf-pdf-sidebar__thumbnails zf-scrollbar"
    >
      <div
        v-for="pageNumber in pageCount"
        :key="pageNumber"
        :data-pdf-thumbnail="pageNumber"
        class="mb-3"
      >
        <button
          type="button"
          class="zf-pdf-sidebar__thumbnail"
          :class="{ 'zf-pdf-sidebar__thumbnail--current': pageNumber === currentPage }"
          :aria-label="`转到第 ${pageNumber} 页`"
          :aria-current="pageNumber === currentPage ? 'page' : undefined"
          @click="emit('navigate', { pageNumber, top: null })"
        >
          <span
            class="zf-pdf-sidebar__paper"
            :style="{
              aspectRatio: thumbnailRatios.get(pageNumber) ?? pageAspectRatios[pageNumber - 1],
            }"
          >
            <canvas
              width="1"
              height="1"
              class="h-full w-full"
              :class="{ 'opacity-0': thumbnailStates.get(pageNumber) !== 'ready' }"
            />
            <span
              v-if="thumbnailStates.get(pageNumber) === 'error'"
              class="absolute inset-0 flex items-center justify-center bg-surface text-xs text-secondary"
              >缩略图加载失败</span
            >
            <span
              v-else-if="thumbnailStates.get(pageNumber) !== 'ready'"
              class="absolute inset-0 flex items-center justify-center bg-surface text-placeholder"
              ><span class="zf-spinner h-4 w-4" aria-label="加载缩略图"
            /></span>
          </span>
          <span class="mt-2 text-xs tabular-nums">{{ pageNumber }}</span>
        </button>
        <button
          v-if="thumbnailStates.get(pageNumber) === 'error'"
          type="button"
          class="mt-1 w-full text-xs text-zp"
          :aria-label="`重试第 ${pageNumber} 页缩略图`"
          @click="retryThumbnail(pageNumber)"
        >
          重试
        </button>
      </div>
    </div>
    <div
      v-else
      v-loading="outlineLoading"
      class="zf-scrollbar min-h-0 flex-1 overflow-auto px-2 pb-4"
    >
      <ZEmptyState
        v-if="outlineError"
        illustration="error"
        label="目录加载失败"
        description="可重试读取，或通过缩略图定位页面。"
        compact
      >
        <el-button size="small" @click="emit('retry-outline')">重试</el-button>
      </ZEmptyState>
      <ZEmptyState
        v-else-if="!outlineLoading && !outline.length"
        illustration="document-outline"
        label="此文档未包含目录"
        description="可以通过缩略图或页码定位内容。"
        compact
      >
        <el-button size="small" @click="tab = 'thumbnails'">查看缩略图</el-button>
      </ZEmptyState>
      <nav v-else aria-label="文档目录">
        <div
          v-for="entry in visibleOutline"
          :key="entry.id"
          class="zf-pdf-sidebar__outline-row"
          :class="{
            'zf-pdf-sidebar__outline-row--current': entry.id === activeOutlineId,
            'hover:bg-zf-hover':
              entry.id !== activeOutlineId && (entry.target || entry.hasChildren),
          }"
          :style="{ paddingLeft: `${Math.min(entry.depth, 6) * 12}px` }"
        >
          <button
            v-if="entry.hasChildren"
            type="button"
            class="zf-pdf-sidebar__branch"
            :aria-label="`${collapsed.has(entry.id) ? '展开' : '折叠'}${entry.title}`"
            :aria-expanded="!collapsed.has(entry.id)"
            @click="toggleBranch(entry.id)"
          >
            <i-lucide-chevron-right v-if="collapsed.has(entry.id)" class="h-3.5 w-3.5" />
            <i-lucide-chevron-down v-else class="h-3.5 w-3.5" />
          </button>
          <span v-else-if="hasOutlineBranches" class="w-6 shrink-0" />
          <button
            type="button"
            class="zf-pdf-sidebar__outline-item"
            :disabled="!entry.target"
            :title="entry.target ? entry.title : '此目录项没有文档内跳转目标'"
            :aria-current="entry.id === activeOutlineId ? 'location' : undefined"
            @click="entry.target && emit('navigate', entry.target)"
          >
            <span class="min-w-0 break-words">{{ entry.title }}</span>
            <span v-if="entry.target" class="shrink-0 text-xs tabular-nums text-secondary">{{
              entry.target.pageNumber
            }}</span>
          </button>
        </div>
      </nav>
    </div>
    <div
      class="flex shrink-0 justify-between border-t border-border-light px-4 py-3 text-xs text-secondary"
    >
      <span>PDF 文档</span><span>{{ pageCount }} 页</span>
    </div>
  </aside>
</template>

<script setup lang="ts">
import type { PDFDocumentProxy } from 'pdfjs-dist'
import type { PdfNavigationTarget, PdfOutlineEntry } from '~/types/pdf'
import usePdfThumbnails from '~/composables/file/usePdfThumbnails'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import ListTreeIcon from '~icons/lucide/list-tree'
import LayoutGridIcon from '~icons/lucide/layout-grid'

const props = defineProps<{
  document: PDFDocumentProxy
  pageCount: number
  currentPage: number
  pageAspectRatios: string[]
  outline: PdfOutlineEntry[]
  outlineLoading: boolean
  outlineError: boolean
  visible: boolean
  overlay: boolean
}>()
const emit = defineEmits<{
  close: []
  navigate: [target: PdfNavigationTarget]
  'retry-outline': []
}>()
const sidebarRef = ref<HTMLElement | null>(null)
const closeRef = ref<HTMLButtonElement | null>(null)
const thumbnailsRef = ref<HTMLElement | null>(null)
const tab = ref('thumbnails')
const tabs = [
  { label: '缩略图', value: 'thumbnails', icon: LayoutGridIcon },
  { label: '目录', value: 'outline', icon: ListTreeIcon },
]
const collapsed = ref(new Set<string>())
const hasOutlineBranches = computed(() => props.outline.some((entry) => entry.hasChildren))
const visibleOutline = computed(() =>
  props.outline.filter((entry) => !entry.ancestors.some((id) => collapsed.value.has(id)))
)
const activeOutlineId = computed(() => {
  let active: PdfOutlineEntry | undefined
  for (const entry of props.outline) {
    if (
      entry.target &&
      entry.target.pageNumber <= props.currentPage &&
      (!active?.target || entry.target.pageNumber >= active.target.pageNumber)
    )
      active = entry
  }
  return active?.id
})
const toggleBranch = (id: string) => {
  if (collapsed.value.has(id)) collapsed.value.delete(id)
  else collapsed.value.add(id)
}
const {
  states: thumbnailStates,
  ratios: thumbnailRatios,
  retry: retryThumbnail,
} = usePdfThumbnails(
  computed(() => props.document),
  computed(() => (props.visible ? thumbnailsRef.value : null))
)
const onKeydown = (event: KeyboardEvent) => {
  if (!props.overlay || event.key !== 'Tab') return
  const buttons = Array.from(
    sidebarRef.value?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled)'
    ) ?? []
  ).filter((element) => element.offsetParent !== null)
  const first = buttons[0]
  const last = buttons[buttons.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}
watch(
  () => props.overlay,
  (overlay) => {
    if (overlay) nextTick(() => closeRef.value?.focus())
  }
)
watch(
  [() => props.currentPage, () => props.visible, tab, thumbnailsRef],
  async () => {
    await nextTick()
    const container = props.visible ? thumbnailsRef.value : null
    const item = container?.querySelector<HTMLElement>(
      `[data-pdf-thumbnail="${props.currentPage}"]`
    )
    if (!container || !item) return
    const bounds = container.getBoundingClientRect()
    const target = item.getBoundingClientRect()
    if (target.top < bounds.top || target.bottom > bounds.bottom)
      container.scrollTop += target.top - bounds.top - (bounds.height - target.height) / 2
  },
  { flush: 'post' }
)
onMounted(() => {
  if (props.overlay) closeRef.value?.focus()
})
</script>

<style scoped>
.zf-pdf-sidebar {
  @apply flex h-full min-h-0 shrink-0 flex-col border-r border-border-light bg-surface;
  width: 234px;
}
.zf-pdf-sidebar__tabs :deep(.el-segmented__item-selected) {
  visibility: hidden;
}
.zf-pdf-sidebar__tabs :deep(.el-segmented__item) {
  transition: none;
}
.zf-pdf-sidebar__tabs :deep(.el-segmented__item.is-selected) {
  @apply bg-surface shadow-sm dark:bg-white/10 dark:shadow-none;
}
.zf-pdf-sidebar__tabs :deep(input:focus-visible + .el-segmented__item-label::after) {
  @apply pointer-events-none absolute inset-0 rounded-zf-sm outline outline-2 -outline-offset-2 outline-zp;
  content: '';
}
.zf-pdf-sidebar__thumbnails {
  @apply min-h-0 flex-1 overflow-auto px-6 pb-4;
}
.zf-pdf-sidebar__thumbnail {
  @apply flex w-full flex-col items-center rounded-zf-md border border-transparent px-2 py-3 text-secondary transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}
.zf-pdf-sidebar__thumbnail--current {
  @apply border-zp/40 bg-zp/10 font-semibold text-zp;
}
.zf-pdf-sidebar__paper {
  @apply relative block max-w-full border border-border bg-surface shadow-sm;
  width: 132px;
}
.zf-pdf-sidebar__thumbnail--current .zf-pdf-sidebar__paper {
  @apply ring-2 ring-zp ring-offset-1 ring-offset-surface;
}
.zf-pdf-sidebar__outline-row {
  @apply my-0.5 flex items-start rounded-zf-sm text-regular;
}
.zf-pdf-sidebar__outline-row--current {
  @apply relative bg-zp/10 text-zp;
}
.zf-pdf-sidebar__outline-row--current::before {
  @apply pointer-events-none absolute start-0 top-1/4 h-1/2 rounded-full bg-zp;
  width: 3px;
  content: '';
}
.zf-pdf-sidebar__branch {
  @apply flex h-9 w-6 shrink-0 items-center justify-center rounded-zf-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}
.zf-pdf-sidebar__outline-item {
  @apply flex min-w-0 flex-1 items-start justify-between gap-2 rounded-zf-sm py-2 pl-1 pr-2 text-left text-sm first:pl-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp disabled:cursor-default;
}
@media (max-width: 767px) {
  .zf-pdf-sidebar {
    width: min(274px, 85%);
  }
}
</style>
