<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="zf-file-contextmenu-layer"
      role="dialog"
      aria-modal="true"
      :aria-label="menuTitle"
      data-testid="file-context-menu"
      @keydown="keydown"
    >
      <button
        type="button"
        class="zf-file-contextmenu-layer__shade"
        :class="{ 'zf-file-contextmenu-layer__shade--mobile': isMobile }"
        aria-label="关闭操作菜单"
        tabindex="-1"
        @click.stop="hide()"
        @contextmenu.prevent="hide()"
      />
      <ContextMenuPanel
        :ref="(panel) => setPanel(0, panel)"
        class="zf-file-contextmenu-layer__panel"
        :style="panelStyle(0)"
        :title="menuTitle"
        :subtitle="selectionSubtitle"
        :icon="mobileBranch ? undefined : selectionIcon"
        :mobile="isMobile"
        :back="Boolean(mobileBranch)"
        :data-contextmenu-depth="isMobile ? path.length : 0"
        @back="back"
        @close="hide()"
        @scroll="onScroll(0)"
      >
        <div role="menu" :aria-label="mobileBranch ? mobileBranch.label : '文件与目录操作'">
          <div
            v-for="(group, index) in displayedGroups"
            :key="index"
            class="zf-file-contextmenu-layer__group"
            role="group"
          >
            <ContextMenuActionNode
              v-for="action in group"
              :key="action.key"
              :action="action"
              :expanded="path[isMobile ? path.length : 0] === action.key"
              :mobile="isMobile"
              @select="select($event, isMobile ? path.length : 0)"
              @hover="(action, event) => hover(action, 0, event)"
            />
          </div>
        </div>
        <template #footer>
          <span>{{ displayedGroups.flat().length }} 项操作</span>
          <span v-if="!isMobile" class="flex items-center gap-1.5"
            ><kbd class="rounded-zf-sm border border-border px-1 font-sans">Esc</kbd
            >{{ path.length ? '返回' : '关闭' }}</span
          >
        </template>
      </ContextMenuPanel>
      <template v-if="!isMobile">
        <ContextMenuPanel
          v-for="(branch, index) in branches"
          :key="branch.key"
          :ref="(panel) => setPanel(index + 1, panel)"
          class="zf-file-contextmenu-layer__panel"
          :style="panelStyle(index + 1)"
          :title="branch.label"
          child
          :closable="false"
          :data-contextmenu-depth="index + 1"
          @scroll="onScroll(index + 1)"
        >
          <div role="menu" :aria-label="branch.label" class="py-1">
            <ContextMenuActionNode
              v-for="action in branch.children"
              :key="action.key"
              :action="action"
              :expanded="path[index + 1] === action.key"
              @select="select($event, index + 1)"
              @hover="(action, event) => hover(action, index + 1, event)"
            />
          </div>
        </ContextMenuPanel>
      </template>
    </div>
  </Teleport>
  <MenuCustomizeDialog
    v-if="customizeMounted"
    v-model="customizeVisible"
    title="自定义右键菜单"
    :catalog="contextMenuCatalog"
    :zones="contextMenuZones"
    :build-partition="buildContextMenuPartitionWithSub"
    :persist="saveContextMenuConfig"
    :restore="resetContextMenuConfig"
    mode="contextMenu"
  />
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import useFileContextMenu from '~/composables/file/useFileContextMenu'
import useFileActions from '~/composables/file/useFileActions'
import useFileSelect from '~/composables/file/useFileSelect'
import useContextMenuOverlay from '~/composables/file/useContextMenuOverlay'
import useRouterData from '~/composables/useRouterData'
import useContextMenuCustomize, {
  buildContextMenuPartition,
} from '~/composables/file/useContextMenuCustomize'
const MenuCustomizeDialog = defineAsyncComponent(
  () => import('~/components/file/MenuCustomizeDialog.vue')
)
import useLazyMount from '~/composables/useLazyMount'
import ContextMenuPanel from '~/components/file/ContextMenuPanel.vue'
import ContextMenuActionNode from '~/components/file/ContextMenuActionNode.vue'
import IconCustomize from '~icons/mdi/tune-variant'
import IconMore from '~icons/mdi/dots-horizontal'
import IconFile from '~icons/mdi/file-document-outline'
import IconFiles from '~icons/mdi/file-multiple-outline'
import IconFolder from '~icons/mdi/folder-outline'
import IconCloud from '~icons/mdi/cloud-outline'
import { fileSizeFilter, formatPathForDisplay, isMobile } from '~/utils'
import { toContextMenuAction } from '~/utils/context-menu-layout'
import type { ContextMenuAction } from '~/types/context-menu'

const props = withDefaults(defineProps<{ mode?: 'normal' | 'share' }>(), { mode: 'normal' })
const {
  registerContextMenu,
  unregisterContextMenu,
  resetContextMenuTarget,
  contextMenuTargetFile,
  contextMenuRoot,
} = useFileContextMenu()
const {
  isContextMenuCustomized,
  contextMenuGroups,
  contextMenuMore,
  actionCatalog,
  contextMenuCatalog,
  promotableSubKeys,
} = useFileActions({ mode: props.mode })
const { saveContextMenuConfig, resetContextMenuConfig } = useContextMenuCustomize()
const { selectRows } = useFileSelect()
const { currentPath } = useRouterData()
const customizeVisible = ref(false)
const customizeMounted = useLazyMount(customizeVisible)
const buildContextMenuPartitionWithSub = () =>
  buildContextMenuPartition(actionCatalog.value, promotableSubKeys.value)
const contextMenuZones = [
  { value: 'primary', label: '一级菜单' },
  { value: 'more', label: '更多菜单' },
  { value: 'hidden', label: '隐藏' },
]
const groups = computed<ContextMenuAction[][]>(() => {
  const result = contextMenuGroups.value.map((group) => group.map(toContextMenuAction))
  if (contextMenuMore.value.length)
    result.push([
      {
        key: '__more',
        label: '更多',
        icon: IconMore,
        children: contextMenuMore.value.map(toContextMenuAction),
      },
    ])
  if (props.mode === 'normal')
    result.push([
      {
        key: '__customize',
        label: '自定义菜单',
        icon: IconCustomize,
        handler: () => {
          customizeVisible.value = true
        },
      },
    ])
  return result
})
const actions = computed(() => groups.value.flat())
const {
  visible,
  path,
  branches,
  setPanel,
  panelStyle,
  show,
  hide,
  select,
  hover,
  back,
  keydown,
  onScroll,
} = useContextMenuOverlay(
  actions,
  resetContextMenuTarget,
  () => !isMobile.value && !!contextMenuTargetFile.value && !isContextMenuCustomized.value
)
const contextMenu = { show, hide }
const mobileBranch = computed(() => (isMobile.value ? branches.value.at(-1) : undefined))
const displayedGroups = computed(() =>
  mobileBranch.value ? [mobileBranch.value.children] : groups.value
)
const selected = computed(() => {
  if (contextMenuRoot.value) return [contextMenuRoot.value]
  return contextMenuTargetFile.value ? selectRows.value : []
})
const menuTitle = computed(() => {
  if (mobileBranch.value) return mobileBranch.value.label
  if (selected.value.length === 1) return selected.value[0].displayName || selected.value[0].name
  return selected.value.length ? '已选 ' + selected.value.length + ' 项' : '当前目录'
})
const selectionSubtitle = computed(() => {
  if (!selected.value.length)
    return props.mode === 'share' ? '分享目录' : formatPathForDisplay(currentPath.value)
  if (selected.value.length === 1) {
    const row = selected.value[0]
    if (row.type === 'ROOT') return row.icon === 'folder' ? '文件夹' : '存储空间'
    return row.type === 'FOLDER' ? '文件夹' : '文件 · ' + fileSizeFilter(row, null, row.size)
  }
  const files = selected.value.filter((row) => row.type === 'FILE').length
  const folders = selected.value.filter((row) => row.type === 'FOLDER').length
  return [files ? files + ' 个文件' : '', folders ? folders + ' 个文件夹' : '']
    .filter(Boolean)
    .join(' · ')
})
const selectionIcon = computed(() => {
  if (selected.value.length > 1) return IconFiles
  if (
    !selected.value.length ||
    selected.value[0].type === 'FOLDER' ||
    selected.value[0].icon === 'folder'
  )
    return IconFolder
  return selected.value[0].type === 'ROOT' ? IconCloud : IconFile
})
watch(currentPath, () => hide(false))
onMounted(() => registerContextMenu(contextMenu))
onBeforeUnmount(() => unregisterContextMenu(contextMenu))
</script>

<style scoped>
.zf-file-contextmenu-layer {
  @apply relative z-popover;
}
.zf-file-contextmenu-layer__shade {
  @apply fixed inset-0 h-full w-full bg-transparent;
}
.zf-file-contextmenu-layer__shade--mobile {
  background-color: var(--el-overlay-color-lighter);
  opacity: 0.2;
}
.zf-file-contextmenu-layer__panel {
  @apply relative;
  animation: zf-file-contextmenu-enter 160ms ease-out;
}
.zf-file-contextmenu-layer__group {
  @apply border-b border-border-light py-1 last:border-b-0 last:pb-0;
}
@keyframes zf-file-contextmenu-enter {
  from {
    opacity: 0;
    transform: translateY(4px) scale(0.985);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-file-contextmenu-layer__panel {
    animation: none;
  }
}
</style>
