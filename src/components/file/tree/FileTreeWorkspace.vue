<script setup lang="ts">
import FileTreePanel from './FileTreePanel.vue'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import useFileTree, { type TreeLine } from '~/composables/file/useFileTree'
import useFileTreePreferences from '~/composables/file/useFileTreePreferences'
import { isMobile } from '~/utils'

const { names, open, account } = useFileTreePreferences()
const { rows, active, load, toggle, navigate, retry, storageListLoaded } = useFileTree(
  open,
  account
)
const workspace = ref<HTMLElement>()
const main = computed(() => workspace.value?.closest<HTMLElement>('.el-main'))
const { height } = useElementSize(main)
const panel = computed(() => ({
  rows: rows.value,
  active: active.value,
  mobile: isMobile.value,
  sourcesLoaded: storageListLoaded.value,
  visible: open.value,
  loadChildren: (line: TreeLine) => load(line.dir),
}))
function focusTrigger() {
  requestAnimationFrame(() =>
    workspace.value
      ?.querySelector<HTMLElement>('[data-open-file-tree]')
      ?.focus({ preventScroll: true })
  )
}
function close() {
  open.value = false
  if (!isMobile.value) focusTrigger()
}
const actions = {
  close,
  toggle: (line: TreeLine) => toggle(line.dir),
  retry: (line: TreeLine) => retry(line.dir),
  go: async (line: TreeLine) => {
    if ((await navigate(line.dir)) && isMobile.value) close()
  },
}
function expand() {
  open.value = true
  if (!isMobile.value)
    nextTick(() =>
      workspace.value
        ?.querySelector<HTMLElement>('[data-close-file-tree]')
        ?.focus({ preventScroll: true })
    )
}
</script>
<template>
  <div
    ref="workspace"
    class="zf-tree-workspace"
    :class="{ 'is-open': open && !isMobile }"
    :style="{ '--tree-height': height + 'px' }"
  >
    <aside
      v-if="!isMobile"
      class="zf-tree-workspace__rail"
      :inert="!open"
      aria-label="目录导航"
      @contextmenu.stop
    >
      <FileTreePanel v-model:names="names" v-bind="panel" v-on="actions" />
    </aside>
    <ZDrawer
      v-else
      v-model="open"
      title="目录树"
      direction="ltr"
      layout="flush"
      size="min(300px, 86vw)"
      append-to-body
      :close-on-back="false"
      close-on-click-modal
      class="zf-tree-drawer"
      @closed="focusTrigger"
    >
      <FileTreePanel v-model:names="names" v-bind="panel" v-on="actions" />
    </ZDrawer>
    <slot :open="open" :expand="expand" :ready="account !== null" />
  </div>
</template>
<style scoped lang="scss">
.zf-tree-workspace {
  --tree-width: clamp(228px, 20vw, 288px);
  display: grid;
  grid-template-columns: 0 minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  min-width: 0;
  &.is-open {
    grid-template-columns: var(--tree-width) minmax(0, 1fr);
  }
}
.zf-tree-workspace__rail {
  position: sticky;
  top: 0;
  align-self: start;
  height: var(--tree-height);
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  border-radius: inherit;
  border-start-end-radius: 0;
  border-end-end-radius: 0;
  > div {
    width: var(--tree-width);
    border-right: 1px solid var(--el-border-color-light);
  }
}
.zf-tree-workspace:not(.is-open) .zf-tree-workspace__rail {
  visibility: hidden;
}
@media (min-width: 768px) and (prefers-reduced-motion: no-preference) {
  .zf-tree-workspace:not(.is-open) .zf-tree-workspace__rail {
    transition: visibility 0s 180ms;
  }
  .zf-tree-workspace {
    transition: grid-template-columns 180ms ease-out;
  }
}
@media (max-width: 767px) {
  .zf-tree-workspace {
    display: block;
  }
}
@media (prefers-reduced-motion: reduce) {
  :global(.el-drawer-fade-enter-active:has(.zf-tree-drawer)),
  :global(.el-drawer-fade-leave-active:has(.zf-tree-drawer)),
  :global(.zf-tree-drawer) {
    transition: none !important;
    animation: none !important;
  }
}
</style>
