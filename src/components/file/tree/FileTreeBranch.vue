<script lang="ts">
import type { TreeLine } from '~/composables/file/useFileTree'
export interface FileTreeNode {
  line: TreeLine
  children: FileTreeNode[]
}
</script>
<script setup lang="ts">
import SiteFileIcon from '~/components/SiteFileIcon.vue'
import type { TreeNames } from '~/composables/file/useFileTreePreferences'
import Chevron from '~icons/heroicons/chevron-right'
import Home from '~icons/heroicons/home'
import FolderOutline from '~icons/lucide/folder'

const props = defineProps<{
  node: FileTreeNode
  names: TreeNames
  mobile: boolean
  actions: {
    toggle: (line: TreeLine) => void
    go: (line: TreeLine) => void
    retry: (line: TreeLine) => void
  }
}>()
const line = computed(() => props.node.line)
const group = ref<HTMLElement>()
const children = shallowRef(props.node.children)
let pointerToggle = false
let motion: Animation | undefined
let revision = 0
function toggle(event: MouseEvent) {
  pointerToggle = event.detail > 0
  props.actions.toggle(line.value)
}
watch(
  () => props.node,
  async (node, previous) => {
    const expanded = node.line.expanded
    const changed = expanded !== previous.line.expanded
    const resolved =
      previous.children.some((child) => child.line.pending) &&
      !node.children.some((child) => child.line.pending)
    if (!changed && !(expanded && resolved)) {
      if (expanded) children.value = node.children
      return
    }
    const el = group.value
    const version = ++revision
    if (!el || !pointerToggle || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      motion?.cancel()
      children.value = node.children
      pointerToggle = false
      return
    }
    const height = el.getBoundingClientRect().height
    const opacity = getComputedStyle(el).opacity
    motion?.cancel()
    if (expanded) children.value = node.children
    await nextTick()
    if (version !== revision) return
    const target = expanded ? el.scrollHeight : 0
    motion = el.animate(
      [
        { height: height + 'px', opacity: height ? opacity : 0.45 },
        { height: target + 'px', opacity: expanded ? 1 : 0.35 },
      ],
      { duration: expanded ? 180 : 135, easing: 'cubic-bezier(0.2, 0.75, 0.25, 1)', fill: 'both' }
    )
    motion.onfinish = () => {
      if (version !== revision) return
      motion?.cancel()
      motion = undefined
      children.value = props.node.children
      pointerToggle = Boolean(props.node.children.some((child) => child.line.pending))
    }
  }
)
onBeforeUnmount(() => {
  revision++
  motion?.cancel()
})
function parts(name: string) {
  const chars = Array.from(name)
  return chars.length > 12 ? [chars.slice(0, -4).join(''), chars.slice(-4).join('')] : [name, '']
}
</script>
<template>
  <div
    :data-tree-autoload="line.awaitingChildren ? line.id : undefined"
    class="zf-file-tree__row"
    :class="{
      'is-current': line.current,
      'is-notice': line.kind === 'notice',
    }"
    :style="{ '--level': names === 'fit' ? Math.min(line.depth, 6) : line.depth }"
  >
    <template v-if="line.kind === 'notice'">
      <span
        class="zf-file-tree__notice zf-file-tree__branch-notice"
        :class="{ 'is-pending': line.pending }"
        role="status"
      >
        <span v-if="line.pending" class="zf-file-tree__spinner" aria-hidden="true"></span>
        <FolderOutline v-else class="zf-file-tree__empty-icon" aria-hidden="true" />
        {{ line.message }}
      </span>
    </template>
    <template v-else-if="line.kind === 'error'">
      <div class="zf-file-tree__error" role="status">
        <span>{{ line.message }}</span>
        <button type="button" @click="line.locked ? actions.go(line) : actions.retry(line)">
          {{ line.locked ? '进入目录验证' : '重试' }}
        </button>
      </div>
    </template>
    <template v-else>
      <button
        v-if="line.expandable"
        type="button"
        class="zf-file-tree__turn"
        :aria-expanded="line.expanded"
        :aria-label="(line.expanded ? '收起' : '展开') + line.dir.name"
        @click="toggle"
      >
        <Chevron />
      </button>
      <span v-else class="zf-file-tree__turn" />
      <button
        type="button"
        class="zf-file-tree__name"
        :class="{ 'is-full': names === 'full' }"
        :title="line.dir.name"
        :aria-label="line.dir.name"
        :aria-current="line.current ? 'page' : undefined"
        @click="actions.go(line)"
      >
        <Home v-if="line.kind === 'site'" />
        <SiteFileIcon v-else :name="'file-type-' + line.kind" class="size-[18px] shrink-0" />
        <span v-if="mobile || names === 'full'" class="zf-file-tree__text">{{
          line.dir.name
        }}</span>
        <span v-else class="zf-file-tree__text">
          <span v-for="(part, i) in parts(line.dir.name)" :key="i">{{ part }}</span>
        </span>
      </button>
      <span
        v-if="line.current && names === 'fit' && line.depth > 7"
        class="shrink-0 pl-1 text-xs font-normal text-secondary"
        >{{ line.depth - 1 }} 层</span
      >
    </template>
  </div>
  <div v-if="line.expandable" ref="group" class="zf-file-tree__children" :inert="!line.expanded">
    <FileTreeBranch
      v-for="child in children"
      :key="child.line.kind + ':' + child.line.id"
      :node="child"
      :names="names"
      :mobile="mobile"
      :actions="actions"
    />
  </div>
</template>
<style scoped lang="scss">
.zf-file-tree__children {
  overflow: clip;
}
.zf-file-tree__row {
  @apply relative flex min-w-0 items-center rounded-zf-sm;
  min-height: 34px;
  padding-inline: calc(var(--level) * 11px) 5px;
  &:not(.is-notice):hover {
    background: var(--zf-hover-bg);
  }
  &.is-current {
    @apply text-zp;
    background: var(--el-color-primary-light-9);
    font-weight: 600;
  }
  &.is-current::before {
    content: '';
    position: absolute;
    inset-inline-start: 0;
    top: 25%;
    height: 50%;
    width: 3px;
    border-radius: 2px;
    background: var(--el-color-primary);
  }
}
.zf-file-tree__turn {
  @apply grid shrink-0 place-items-center text-secondary;
  width: 24px;
  height: 32px;
  svg {
    width: 13px;
    height: 13px;
  }
  &[aria-expanded='true'] svg {
    transform: rotate(90deg);
  }
}
.zf-file-tree__name {
  @apply flex min-w-0 flex-1 items-center gap-1.5 self-stretch text-left;
  svg {
    width: 18px;
    height: 18px;
    flex: none;
  }
}
.zf-file-tree__text {
  @apply flex min-w-0 whitespace-nowrap;
  span:first-child {
    @apply truncate;
  }
  span:last-child:not(:first-child) {
    flex: none;
  }
}
.zf-file-tree__name.is-full {
  min-width: max-content;
}
.zf-file-tree__notice,
.zf-file-tree__error {
  @apply py-1 pl-3 text-xs text-secondary;
}
.zf-file-tree__branch-notice {
  @apply flex items-center gap-2 pl-5;
  &.is-pending {
    @apply text-zp;
  }
}
.zf-file-tree__empty-icon,
.zf-file-tree__spinner {
  width: 13px;
  height: 13px;
  flex: none;
}
.zf-file-tree__spinner {
  @apply rounded-full border-2 border-border-light border-t-zp motion-safe:animate-spin;
  animation-duration: 800ms;
}
.zf-file-tree__error {
  @apply flex flex-wrap gap-1;
  max-width: 180px;
  overflow-wrap: anywhere;
  button {
    color: var(--el-color-primary);
  }
}
@media (max-width: 767px) {
  .zf-file-tree__row {
    min-height: 40px;
  }
  .zf-file-tree__name:not(.is-full) .zf-file-tree__text {
    display: block;
    white-space: normal;
    overflow-wrap: anywhere;
    padding-block: 5px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .zf-file-tree__turn svg {
    transition: transform 145ms ease-out;
  }
}
</style>
