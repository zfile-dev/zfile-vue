<template>
  <teleport to="body">
    <transition name="zf-mobile-action-bar-slide">
      <div
        v-if="shouldShow"
        ref="barWrapperRef"
        class="bottom-safe-4 pointer-events-none fixed inset-x-4 z-modal flex justify-center"
        :style="positionStyle"
        role="toolbar"
        :aria-label="`已选 ${selectRows.length} 项，其中文件 ${selectFiles.length} 个、文件夹 ${selectFolders.length} 个，批量操作`"
      >
        <div
          class="zf-glass pointer-events-auto flex w-full max-w-[600px] flex-col gap-3 rounded-zf-xl border border-border-light px-4 py-3 shadow-2xl dark:shadow-black/40"
        >
          <div class="flex items-center justify-between px-1">
            <span
              class="flex items-center gap-1.5 text-xs font-medium text-secondary"
              role="status"
              aria-live="polite"
            >
              已选
              <span class="font-bold text-primary">
                {{ selectRows.length }}
              </span>
              项
              <span class="mx-0.5 h-3 w-px bg-border" />
              <span class="flex items-center gap-1">
                <FileTypeIcon name="file-type-file" class="size-3.5" />
                {{ selectFiles.length }}
              </span>
              <span class="flex items-center gap-1">
                <FileTypeIcon name="file-type-folder" class="size-3.5" />
                {{ selectFolders.length }}
              </span>
            </span>
            <div class="flex items-center gap-1">
              <button
                type="button"
                class="zf-icon-btn zf-icon-btn--md"
                aria-label="自定义操作栏"
                @click="openCustomize"
              >
                <IconCustomize />
              </button>
              <button
                type="button"
                class="rounded-zf-md border-none bg-transparent px-2 py-1 text-sm font-semibold text-zp transition-colors hover:bg-zp/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp active:bg-zp/10"
                aria-label="清除选中"
                @click="handleClearSelection"
              >
                清除
              </button>
            </div>
          </div>

          <HorizontalScrollArea class="-mx-1" content-class="items-center gap-4 px-1 py-1">
            <template v-for="action in primaryActions" :key="action.key">
              <ActionBarSubMenu
                v-if="action.subMenu && !isMobileDevice"
                :action="action"
                placement="top"
                @select="handleSubItemClick"
              >
                <button
                  type="button"
                  :class="actionButtonClass"
                  :style="{ minWidth: actionButtonWidth }"
                  :disabled="action.disabled"
                  :aria-label="action.label"
                  aria-haspopup="true"
                >
                  <ActionBarButtonContent
                    :icon="action.icon"
                    :label="action.shortLabel || action.label"
                    has-children
                  />
                </button>
              </ActionBarSubMenu>
              <button
                v-else
                type="button"
                :class="actionButtonClass"
                :style="{ minWidth: actionButtonWidth }"
                :disabled="action.disabled"
                :aria-label="action.label"
                @click="handleAction(action)"
              >
                <ActionBarButtonContent
                  :icon="action.icon"
                  :label="action.shortLabel || action.label"
                  :has-children="action.subMenu"
                />
              </button>
            </template>

            <button
              v-if="moreActions.length && isMobileDevice"
              type="button"
              :class="actionButtonClass"
              :style="{ minWidth: actionButtonWidth }"
              aria-label="更多操作"
              aria-haspopup="true"
              @click="openMobileMoreDrawer"
            >
              <ActionBarButtonContent :icon="moreIcon" label="更多" more />
            </button>

            <el-popover
              v-if="moreActions.length && !isMobileDevice"
              v-model:visible="morePopoverVisible"
              trigger="click"
              placement="top-end"
              :width="240"
              :show-arrow="false"
              :popper-style="{ padding: '8px', borderRadius: 'var(--zf-radius-xl)' }"
              popper-class="zf-mobile-drawer__more-popover"
            >
              <template #reference>
                <button
                  type="button"
                  :class="actionButtonClass"
                  :style="{ minWidth: actionButtonWidth }"
                  aria-label="更多操作"
                  aria-haspopup="true"
                  :aria-expanded="morePopoverVisible"
                >
                  <ActionBarButtonContent :icon="moreIcon" label="更多" more />
                </button>
              </template>
              <div class="grid max-h-[min(420px,60vh)] gap-2 overflow-auto">
                <template v-for="action in moreActions" :key="action.key">
                  <ActionBarSubMenu
                    v-if="action.subMenu"
                    :action="action"
                    placement="right-start"
                    @select="handleSubItemClick"
                  >
                    <MobileActionBarItem :action="action" tag="div" />
                  </ActionBarSubMenu>
                  <MobileActionBarItem
                    v-else
                    :action="action"
                    tag="button"
                    @action="handleAction"
                  />
                </template>
              </div>
            </el-popover>
          </HorizontalScrollArea>
        </div>
      </div>
    </transition>
  </teleport>

  <MobileActionDrawer
    v-if="isMobileDevice"
    v-model="actionDrawerVisible"
    :title="currentSubMenuAction?.label || '更多操作'"
    :show-back="subMenuFromMore"
    @back="closeSubMenu"
  >
    <template v-if="currentSubMenuAction">
      <ActionBarSubMenuItem
        v-for="subItem in currentSubMenuAction.subItems || []"
        :key="subItem.key"
        :action="subItem"
        mobile
        @click="handleSubItemClick(subItem)"
      />
    </template>
    <template v-else>
      <MobileActionBarItem
        v-for="action in moreActions"
        :key="action.key"
        :action="action"
        @action="handleAction"
      />
    </template>
  </MobileActionDrawer>

  <MenuCustomizeDialog
    v-if="customizeMounted"
    v-model="customizeVisible"
    title="自定义操作栏"
    :catalog="contextMenuCatalog"
    :zones="actionBarZones"
    :build-partition="buildActionBarPartitionWithSub"
    :persist="saveActionBarConfig"
    :restore="resetActionBarConfig"
    :selection-summary="{
      selected: selectRows.length,
      files: selectFiles.length,
      folders: selectFolders.length,
    }"
  />
</template>

<script setup lang="ts">
import HorizontalScrollArea from '~/components/common/HorizontalScrollArea.vue'
import MobileActionDrawer from '~/components/file/MobileActionDrawer.vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { isMobile, touchNavigation } from '~/utils/models/window'
import { registerDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import useFileSelect from '~/composables/file/useFileSelect'
import useFileActions from '~/composables/file/useFileActions'
import useFileContextMenu from '~/composables/file/useFileContextMenu'
import useFileInteractionConfig from '~/composables/file/useFileInteractionConfig'
import useSelectionBarOverlay from '~/composables/file/useSelectionBarOverlay'
import {
  ACTION_BAR_BUTTON_WIDTH_MOBILE,
  ACTION_BAR_BUTTON_WIDTH_PC,
} from '~/composables/file/useMobileActionLayout'
import IconMore from '~icons/mdi/dots-horizontal-circle'
import ActionBarSubMenuItem from '~/components/file/ActionBarSubMenuItem.vue'
import ActionBarButtonContent from '~/components/file/ActionBarButtonContent.vue'
import MobileActionBarItem from '~/components/file/MobileActionBarItem.vue'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import ActionBarSubMenu from '~/components/file/ActionBarSubMenu.vue'
const MenuCustomizeDialog = defineAsyncComponent(
  () => import('~/components/file/MenuCustomizeDialog.vue')
)
import useLazyMount from '~/composables/useLazyMount'
import IconCustomize from '~icons/mdi/tune-variant'
import useActionBarCustomize, {
  buildInitialPartition,
} from '~/composables/file/useActionBarCustomize'
import useUiLayoutStore from '~/stores/ui-layout'
import type { PropType } from 'vue'
import type { ActionMode, ActionSubItem, FileAction } from '~/composables/file/useFileActions.types'

const props = defineProps({
  mode: {
    type: String as PropType<ActionMode>,
    default: 'mobile',
  },
})

const { selectRows, selectFiles, selectFolders, selectStatistics, clearSelection } = useFileSelect()

const moreIcon = IconMore

const { primaryActions, moreActions, actionCatalog, contextMenuCatalog, promotableSubKeys } =
  useFileActions({ mode: props.mode })
const { contextMenuTargetFile, contextMenuTargetBlank } = useFileContextMenu()
const { toolbarEnabled, hideToolbarWhenContextMenuOpen } = useFileInteractionConfig()
const { saveActionBarConfig, resetActionBarConfig } = useActionBarCustomize()

// 忽略对话框回传的 catalog，防止未提升的子项出现在主栏。
const buildActionBarPartitionWithSub = () =>
  buildInitialPartition(actionCatalog.value, promotableSubKeys.value)

const actionBarZones = [
  { value: 'primary', label: '主栏' },
  { value: 'more', label: '更多' },
  { value: 'hidden', label: '隐藏' },
]

const uiLayout = useUiLayoutStore()
const positionStyle = computed(() => {
  if (uiLayout.audioDockHeight <= 0) return {}
  return {
    bottom: `calc(1rem + env(safe-area-inset-bottom) + ${uiLayout.audioDockHeight}px)`,
  }
})

const isMobileDevice = computed(() => isMobile.value || touchNavigation.value)
const actionButtonWidth = computed(
  () => `${isMobileDevice.value ? ACTION_BAR_BUTTON_WIDTH_MOBILE : ACTION_BAR_BUTTON_WIDTH_PC}px`
)
const actionButtonClass =
  'group flex flex-none flex-col items-center gap-1.5 border-none bg-transparent p-0 transition-transform duration-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zp active:scale-95 disabled:cursor-not-allowed disabled:opacity-40'
const actionDrawerVisible = ref(false)
const morePopoverVisible = ref(false)
const currentSubMenuAction = ref<FileAction | null>(null)
const subMenuFromMore = ref(false)
const customizeVisible = ref(false)
const customizeMounted = useLazyMount(customizeVisible)

const contextMenuVisible = computed(
  () => contextMenuTargetFile.value === true || contextMenuTargetBlank.value === true
)
const shouldShow = computed(
  () =>
    toolbarEnabled.value === true &&
    selectStatistics.value.isSelected &&
    (hideToolbarWhenContextMenuOpen.value !== true || contextMenuVisible.value !== true)
)

const barWrapperRef = ref<HTMLElement | null>(null)
useSelectionBarOverlay(barWrapperRef, shouldShow)

const handleAction = (action: FileAction | null | undefined) => {
  if (!action || action.disabled) {
    return
  }
  if (action.subMenu && action.subItems?.length > 0) {
    morePopoverVisible.value = false
    subMenuFromMore.value = actionDrawerVisible.value
    currentSubMenuAction.value = action
    actionDrawerVisible.value = true
    return
  }
  closeActionDrawer()
  morePopoverVisible.value = false
  action.handler?.()
}

const handleSubItemClick = (subItem: ActionSubItem | undefined) => {
  closeActionDrawer()
  morePopoverVisible.value = false
  subItem?.handler?.()
}

const closeSubMenu = () => {
  currentSubMenuAction.value = null
  subMenuFromMore.value = false
}

const closeActionDrawer = () => {
  closeSubMenu()
  actionDrawerVisible.value = false
}

let releaseSubMenuBack: (() => void) | null = null
watch(
  () => actionDrawerVisible.value && subMenuFromMore.value,
  (active) => {
    if (active && !releaseSubMenuBack) {
      releaseSubMenuBack = registerDialogBackClose(closeSubMenu)
    } else if (!active && releaseSubMenuBack) {
      releaseSubMenuBack()
      releaseSubMenuBack = null
    }
  },
  { flush: 'sync' }
)

watch(actionDrawerVisible, (visible) => {
  if (!visible) closeSubMenu()
})

const handleClearSelection = () => {
  clearSelection()
}

const openMobileMoreDrawer = () => {
  closeSubMenu()
  actionDrawerVisible.value = true
}

const openCustomize = () => {
  closeActionDrawer()
  morePopoverVisible.value = false
  customizeVisible.value = true
}

watch(shouldShow, (visible) => {
  if (visible) return
  closeActionDrawer()
  morePopoverVisible.value = false
})

onBeforeUnmount(() => {
  closeActionDrawer()
  morePopoverVisible.value = false
})
</script>

<style scoped>
.zf-mobile-action-bar-slide-enter-active {
  transition:
    transform 0.4s cubic-bezier(0.19, 1, 0.22, 1),
    opacity 0.4s cubic-bezier(0.19, 1, 0.22, 1);
  transition-delay: 0.15s;
}

.zf-mobile-action-bar-slide-leave-active {
  transition:
    transform 0.4s cubic-bezier(0.19, 1, 0.22, 1),
    opacity 0.4s cubic-bezier(0.19, 1, 0.22, 1);
}

.zf-mobile-action-bar-slide-enter-from,
.zf-mobile-action-bar-slide-leave-to {
  transform: translateY(120%) scale(0.95);
  opacity: 0;
}
</style>
