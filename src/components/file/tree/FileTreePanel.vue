<script setup lang="ts">
import FileTreeBranch, { type FileTreeNode } from './FileTreeBranch.vue'
import type { TreeLine } from '~/composables/file/useFileTree'
import type { TreeNames } from '~/composables/file/useFileTreePreferences'
import Chevron from '~icons/heroicons/chevron-right'
import TreeIcon from '~icons/lucide/folder-tree'
import Collapse from '~icons/lucide/panel-left-close'

const props = defineProps<{
  rows: TreeLine[]
  active: string
  mobile: boolean
  visible: boolean
  loadChildren: (line: TreeLine) => Promise<void>
  sourcesLoaded: boolean
}>()
const names = defineModel<TreeNames>('names', { required: true })
const emit = defineEmits<{
  toggle: [line: TreeLine]
  go: [line: TreeLine]
  retry: [line: TreeLine]
  close: []
}>()
const viewport = ref<HTMLElement>(),
  content = ref<HTMLElement>()
const pan = reactive({ range: 0, x: 0 })
function measure() {
  const el = viewport.value
  if (el) {
    pan.range = el.scrollWidth - el.clientWidth
    pan.x = el.scrollLeft
  }
}
let reading = false
async function loadVisibleAncestors() {
  if (reading) return
  reading = true
  try {
    while (props.visible && viewport.value) {
      const el = viewport.value,
        box = el.getBoundingClientRect()
      if (!box.height) break
      const target = Array.from(el.querySelectorAll<HTMLElement>('[data-tree-autoload]'))
        .reverse()
        .find((node) => {
          if (node.closest('[inert]')) return false
          const r = node.getBoundingClientRect()
          return r.bottom > box.top && r.top < box.bottom
        })
      const row =
        target &&
        props.rows.find((line) => line.id === target.dataset.treeAutoload && line.awaitingChildren)
      if (!row) break
      await props.loadChildren(row)
      await nextTick()
    }
  } finally {
    reading = false
  }
}
const scheduleRead = useDebounceFn(loadVisibleAncestors, 60)
function onScroll() {
  measure()
  void scheduleRead()
}
useResizeObserver(content, onScroll)
useResizeObserver(viewport, () => {
  reveal()
  void scheduleRead()
})
watch(() => props.rows, scheduleRead, { flush: 'post' })
function move(by: number) {
  const el = viewport.value
  if (el) el.scrollBy({ left: by * el.clientWidth * 0.75 })
}
function reveal() {
  const el = viewport.value
  const current = el?.querySelector<HTMLElement>('[aria-current="page"]')
  if (!props.visible || !el || !current) return
  const r = current.getBoundingClientRect(),
    box = el.getBoundingClientRect()
  if (r.bottom > box.top + el.clientHeight - 4)
    el.scrollTop += r.bottom - box.top - el.clientHeight + 4
  else if (r.top < box.top) el.scrollTop += r.top - box.top
  if (names.value === 'fit') el.scrollLeft = 0
  else if (r.left < box.left || r.left > box.right - 60) el.scrollLeft += r.left - box.left - 25
  measure()
}
onMounted(reveal)
watch(
  [() => props.active, names, () => props.rows.some((r) => r.current), () => props.visible],
  reveal,
  {
    flush: 'post',
  }
)
const actions = {
  toggle: (line: TreeLine) => emit('toggle', line),
  go: (line: TreeLine) => emit('go', line),
  retry: (line: TreeLine) => emit('retry', line),
}
const roots = computed(() => {
  const nodes: FileTreeNode[] = []
  const ancestors: FileTreeNode[] = []
  for (const line of props.rows) {
    const node: FileTreeNode = { line, children: [] }
    if (line.depth) ancestors[line.depth - 1].children.push(node)
    else nodes.push(node)
    ancestors[line.depth] = node
  }
  return nodes
})
</script>
<template>
  <div
    id="zfile-file-tree"
    class="zf-file-tree"
    :class="{ 'zf-file-tree--full': names === 'full' }"
    @contextmenu.stop
  >
    <div v-if="!mobile" class="zf-file-tree__heading">
      <span> <TreeIcon aria-hidden="true" />目录树</span>
      <button
        class="zf-icon-btn zf-icon-btn--md"
        type="button"
        data-close-file-tree
        title="收起目录树"
        aria-label="收起目录树"
        @click="emit('close')"
      >
        <Collapse />
      </button>
    </div>
    <el-checkbox
      v-model="names"
      class="zf-file-tree__scroll-option"
      true-value="full"
      false-value="fit"
      size="small"
    >
      横向滚动
    </el-checkbox>
    <nav
      ref="viewport"
      aria-label="目录树"
      class="zf-file-tree__scroll zf-scrollbar"
      @scroll.passive="onScroll"
    >
      <div ref="content" class="zf-file-tree__items">
        <FileTreeBranch
          v-for="root in roots"
          :key="root.line.id"
          :node="root"
          :names="names"
          :mobile="mobile"
          :actions="actions"
        />
        <span v-if="!sourcesLoaded" class="zf-file-tree__notice" role="status"
          >正在加载存储源…</span
        >
      </div>
    </nav>
    <div v-if="names === 'full' && pan.range > 1" class="zf-file-tree__pan">
      <span>横向滚动查看全名</span>
      <button type="button" aria-label="向左滚动目录树" :disabled="pan.x <= 1" @click="move(-1)">
        <Chevron class="rotate-180" />
      </button>
      <button
        type="button"
        aria-label="向右滚动目录树"
        :disabled="pan.x >= pan.range - 1"
        @click="move(1)"
      >
        <Chevron />
      </button>
    </div>
  </div>
</template>
<style scoped lang="scss">
.zf-file-tree {
  @apply flex h-full min-h-0 flex-col bg-surface p-3 text-sm text-regular;
}
.zf-file-tree__heading,
.zf-file-tree__heading span,
.zf-file-tree__pan {
  @apply flex items-center;
}
.zf-file-tree__heading {
  @apply mb-2 justify-between font-semibold text-primary;
  span {
    @apply gap-2;
  }
  svg {
    width: 17px;
    height: 17px;
  }
}
.zf-file-tree__scroll-option {
  @apply mb-3 shrink-0 flex-row-reverse justify-between;

  :deep(.el-checkbox__label) {
    @apply pl-0;
  }
}
.zf-file-tree__scroll {
  @apply min-h-0 min-w-0 flex-1 overflow-auto;
  --zf-scrollbar-size: 8px;
  --zf-scrollbar-track-margin: 2px;
  overscroll-behavior: contain;

  &::-webkit-scrollbar-thumb:active {
    background-color: var(--zf-scrollbar-thumb-bg-hover);
  }

  &::-webkit-scrollbar-corner {
    background-color: transparent;
  }

  @supports not selector(::-webkit-scrollbar) {
    scrollbar-width: thin;
    scrollbar-color: var(--zf-scrollbar-thumb-bg) transparent;
  }
}
.zf-file-tree__items {
  position: relative;
  min-width: 100%;
}
.zf-file-tree--full .zf-file-tree__items {
  width: max-content;
}
.zf-file-tree__notice {
  @apply py-1 pl-3 text-xs text-secondary;
}
.zf-file-tree__pan {
  @apply mt-2 gap-1 border-t border-border-light pt-1 text-xs text-secondary;
  span {
    @apply mr-auto;
  }
  button {
    @apply grid h-7 w-7 place-items-center;
  }
  svg {
    width: 14px;
  }
  button:disabled {
    opacity: 0.4;
  }
}
</style>
