<template>
  <ZDialog
    ref="dialogRef"
    v-model="visible"
    show-full-btn
    :form-data="formData"
    :title="title"
    :subtitle="saveDescription"
    :close-on-press-escape="!moreOpen && !activeParent && !draggedKey && !isResizing"
    width="min(90%, 820px)"
    append-to-body
    destroy-on-close
    dialog-class="zf-dialog-max-h-90"
  >
    <div
      ref="editorRoot"
      class="zf-file-menu-customize"
      :style="barStyle"
      data-testid="file-menu-customize"
    >
      <div class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center justify-between gap-1 text-xs text-secondary">
          <span class="font-medium">场景筛选</span>
          <span>布局对所有场景通用，筛选仅影响显示哪些操作</span>
        </div>
        <div
          class="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 lg:gap-1 lg:rounded-zf-md lg:border lg:border-border-light lg:bg-page lg:p-1"
          role="group"
          aria-label="场景筛选"
          data-testid="file-menu-customize-scene"
        >
          <button
            v-for="scene in sceneOptions"
            :key="scene.key"
            type="button"
            class="flex min-h-10 items-center justify-center gap-1.5 rounded-zf-sm border px-2 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zp"
            :class="
              selectionScene === scene.key
                ? 'border-zp/40 bg-zp/5 text-zp lg:border-transparent lg:bg-overlay lg:shadow-sm'
                : 'zf-file-menu-customize__scene border-border-light bg-surface text-secondary hover:text-primary lg:border-transparent lg:bg-transparent'
            "
            :aria-pressed="selectionScene === scene.key"
            :data-testid="`file-menu-customize-scene-${scene.key}`"
            @click="selectionScene = scene.key"
          >
            <i-lucide-layout-grid
              v-if="scene.key === 'all'"
              class="size-4 shrink-0"
              aria-hidden="true"
            />
            <span
              v-else-if="['multipleFiles', 'multipleFolders', 'mixed'].includes(scene.key)"
              class="flex w-7 shrink-0 items-center justify-center"
              aria-hidden="true"
            >
              <span
                class="flex size-5 -rotate-6 items-center justify-center rounded-zf-sm border border-border-light bg-overlay shadow-sm"
                ><FileTypeIcon
                  :name="scene.key === 'multipleFolders' ? 'file-type-folder' : 'file-type-file'"
                  class="size-3.5"
              /></span>
              <span
                class="relative -ml-2 flex size-5 rotate-6 items-center justify-center rounded-zf-sm border border-border-light bg-overlay shadow-sm"
                ><FileTypeIcon
                  :name="scene.key === 'multipleFiles' ? 'file-type-file' : 'file-type-folder'"
                  class="size-3.5"
              /></span>
            </span>
            <FileTypeIcon
              v-else
              :name="
                ['singleFile', 'multipleFiles'].includes(scene.key)
                  ? 'file-type-file'
                  : 'file-type-folder'
              "
              class="size-4 shrink-0"
              aria-hidden="true"
            />
            <span class="whitespace-nowrap">{{
              scene.key === 'mixed' ? '混选' : scene.label
            }}</span>
          </button>
        </div>
      </div>
      <div
        class="zf-file-menu-customize__layout"
        :class="{ 'zf-file-menu-customize__layout--context': isContextMenu }"
      >
        <section class="min-w-0">
          <div class="mb-3 flex flex-wrap items-center gap-2 text-xs">
            <h2 class="font-semibold text-primary">{{ zoneLabel('primary') }}</h2>
            <span class="text-placeholder">{{
              itemsIn('primary').filter((entry) => !entry.separator).length
            }}</span>
            <div
              v-if="isContextMenu"
              class="ml-auto flex gap-1 rounded-zf-sm bg-page p-1"
              role="group"
              aria-label="预览设备"
            >
              <button
                v-for="device in ['desktop', 'mobile'] as const"
                :key="device"
                type="button"
                class="rounded-zf-sm px-2 py-1"
                :class="
                  previewDevice === device
                    ? 'bg-overlay font-medium text-primary shadow-sm'
                    : 'text-secondary hover:text-primary'
                "
                :aria-pressed="previewDevice === device"
                :data-testid="'file-menu-customize-device-' + device"
                @click="previewDevice = device"
              >
                {{ device === 'desktop' ? 'PC' : '手机' }}
              </button>
            </div>
            <span v-if="!isContextMenu" class="ml-auto text-secondary"
              >主栏按顺序优先显示，屏幕放不下时自动收进「更多」。</span
            >
            <div v-if="resizeEnabled" class="ml-auto flex items-center gap-2 text-secondary">
              <span data-testid="file-menu-customize-preview-width"
                >{{ Math.round(currentWidth) }}px</span
              >
              <button
                type="button"
                class="flex items-center gap-1 rounded-zf-sm px-1.5 py-1 hover:bg-zf-hover hover:text-primary disabled:opacity-40"
                :disabled="previewWidth === undefined"
                data-testid="file-menu-customize-reset-width"
                aria-label="复位预览宽度"
                @click="resetWidth"
              >
                <i-lucide-rotate-ccw class="size-3.5" aria-hidden="true" />复位
              </button>
            </div>
          </div>
          <div
            class="zf-file-menu-customize__stage"
            :class="{ 'zf-file-menu-customize__stage--context': isContextMenu }"
          >
            <div
              ref="previewFrame"
              :class="{ 'zf-file-menu-customize__preview-frame--bar': !isContextMenu }"
            >
              <div
                ref="barRef"
                :class="{
                  'zf-file-menu-customize__surface': !isContextMenu,
                  'zf-file-menu-customize__surface--bar': !isContextMenu,
                }"
                :style="surfaceStyle"
              >
                <component
                  :is="isContextMenu ? ContextMenuPanel : 'div'"
                  ref="contextPreviewPanel"
                  v-bind="contextPreviewProps"
                  @back="previewBack"
                >
                  <div
                    v-if="!isContextMenu && selectionSummary"
                    class="mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-1"
                    data-testid="file-menu-customize-selection"
                  >
                    <span
                      class="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-medium text-secondary"
                      role="status"
                      aria-live="polite"
                    >
                      已选
                      <span class="font-bold text-primary">{{ selectionSummary.selected }}</span>
                      项
                      <span class="mx-0.5 h-3 w-px bg-border" />
                      <span class="flex items-center gap-1">
                        <FileTypeIcon name="file-type-file" class="size-3.5" />
                        {{ selectionSummary.files }}
                      </span>
                      <span class="flex items-center gap-1">
                        <FileTypeIcon name="file-type-folder" class="size-3.5" />
                        {{ selectionSummary.folders }}
                      </span>
                    </span>
                    <span
                      class="ml-auto shrink-0 whitespace-nowrap px-2 py-1 text-sm font-semibold text-zp"
                      >清除</span
                    >
                  </div>
                  <MenuCustomizeZone
                    v-show="!isMobileContextPreview || (!moreOpen && !activeParent)"
                    v-bind="zoneProps('primary')"
                    :presentation="isContextMenu ? 'menu' : 'bar'"
                    @drag-start="start"
                    @expand="expand"
                    @remove="removeSeparator"
                  >
                    <button
                      ref="moreTrigger"
                      type="button"
                      class="zf-file-menu-customize__more group"
                      :class="{
                        'zf-menu-option': isContextMenu,
                        'zf-file-menu-customize__more--bar': !isContextMenu,
                        'zf-file-menu-customize__more--expanded': moreOpen && isContextMenu,
                        'zf-file-menu-customize__more--mobile': isMobileContextPreview,
                      }"
                      data-more-trigger
                      data-menu-zone="more"
                      data-testid="file-menu-customize-more"
                      aria-haspopup="dialog"
                      :aria-expanded="moreOpen"
                      @click="toggleMore"
                    >
                      <template v-if="isContextMenu">
                        <IconContextMore class="size-4 shrink-0" aria-hidden="true" />
                        <span>更多</span>
                        <i-lucide-chevron-right class="ml-auto size-3.5" aria-hidden="true" />
                      </template>
                      <ActionBarButtonContent v-else :icon="IconActionBarMore" label="更多" more />
                    </button>
                  </MenuCustomizeZone>
                  <MenuCustomizeZone
                    v-if="isMobileContextPreview && (moreOpen || activeParent)"
                    v-bind="zoneProps(activeParent ? 'nested' : 'more')"
                    :parent-key="activeParent || undefined"
                    presentation="menu"
                    empty-text="将操作拖到这里"
                    @drag-start="start"
                    @expand="expand"
                  />
                  <div
                    v-if="isMobileContextPreview && activeParent && displacedChildren.length"
                    class="mt-2 border-t border-border-light pt-2"
                  >
                    <h4 class="px-2 pb-1 text-xs text-secondary">已移出的子项</h4>
                    <MenuCustomizeRow
                      v-for="entry in displacedChildren"
                      :key="entry.key"
                      :entry="entry"
                      :item="catalogMap.get(entry.key)"
                      :dragged-key="draggedKey"
                      :placement="placementOf(entry)"
                      presentation="menu"
                      mobile
                      @drag-start="start"
                    />
                  </div>
                </component>
              </div>
              <button
                v-if="resizeEnabled"
                type="button"
                role="separator"
                class="group absolute top-0 flex h-full w-5 -translate-x-1/2 cursor-col-resize touch-none items-center justify-center rounded-zf-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                :class="{ 'cursor-col-resize select-none': isResizing }"
                :style="{ left: `${currentWidth}px` }"
                :disabled="maximumWidth <= minimumWidth"
                aria-label="调整操作栏预览宽度"
                aria-orientation="vertical"
                :aria-valuenow="Math.round(currentWidth)"
                :aria-valuemin="Math.round(minimumWidth)"
                :aria-valuemax="Math.round(maximumWidth)"
                data-testid="file-menu-customize-resize"
                @pointerdown="startResize"
                @pointermove="resize"
                @pointerup="finishResize"
                @pointercancel="cancelResize"
                @lostpointercapture="cancelResize"
                @keydown="onResizeKeydown"
                @dblclick="resetWidth"
              >
                <span
                  class="h-8 w-1 rounded-full bg-border-dark group-hover:bg-zp"
                  :class="{ 'bg-zp': isResizing }"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        </section>
        <div v-if="isContextMenu" class="flex min-w-0 flex-col gap-5">
          <section>
            <div class="mb-3 flex flex-wrap items-center gap-2 text-xs">
              <h2 class="font-semibold text-primary">分隔线</h2>
              <span class="text-secondary">拖入两个操作之间，可重复使用</span>
            </div>
            <button
              type="button"
              class="flex min-h-12 w-full cursor-grab touch-none items-center rounded-zf-md border border-border px-3 py-3 text-secondary"
              :data-menu-entry="SEPARATOR_PALETTE_KEY"
              data-menu-drag-handle
              data-testid="file-menu-customize-separator"
              draggable="true"
              aria-label="拖入一条分隔线"
              @dragstart="start(SEPARATOR_PALETTE_KEY, $event)"
            >
              <span class="h-px flex-1 bg-border-dark" />
            </button>
          </section>
          <section>
            <div class="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <h2 class="font-semibold text-primary">{{ zoneLabel('hidden') }}</h2>
              <span class="text-secondary">菜单中不显示</span>
            </div>
            <MenuCustomizeZone
              v-bind="zoneProps('hidden')"
              presentation="chip"
              framed
              empty-text="将不需要的操作拖到这里"
              @drag-start="start"
              @expand="expand"
            />
          </section>
        </div>
      </div>
      <div v-if="!isContextMenu">
        <section class="min-w-0">
          <div class="mb-3 flex items-center gap-2 text-xs">
            <h2 class="font-semibold text-primary">{{ zoneLabel('hidden') }}</h2>
            <span class="text-secondary">菜单中不显示</span>
          </div>
          <MenuCustomizeZone
            v-bind="zoneProps('hidden')"
            presentation="tiles"
            framed
            empty-text="将不需要的操作拖到这里"
            @drag-start="start"
            @expand="expand"
          />
        </section>
      </div>
      <span class="sr-only" aria-live="polite">{{ announcement }}</span>
    </div>
    <template #footer="{ close }">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex">
          <el-button @click="restoreDraft"
            ><i-lucide-rotate-ccw class="mr-1.5 size-4" aria-hidden="true" />恢复默认</el-button
          ><el-button :disabled="!history.length" @click="undo"
            ><i-lucide-undo-2 class="mr-1.5 size-4" aria-hidden="true" />撤销修改</el-button
          >
        </div>
        <div class="ml-auto flex">
          <el-button class="sm:min-w-24" @click="close">取消</el-button
          ><el-button class="sm:min-w-24" type="primary" :disabled="!hasChanges" @click="save"
            >保存</el-button
          >
        </div>
      </div>
      <div ref="overlayRoot" class="text-left" data-menu-overlay>
        <aside
          v-show="moreOpen && !isMobileContextPreview"
          ref="morePanel"
          class="zf-file-menu-customize__popover"
          :class="{
            'zf-file-menu-customize__popover--context': isContextMenu,
            'zf-file-menu-customize__popover--action-more': !isContextMenu,
          }"
          role="dialog"
          aria-modal="false"
          aria-label="更多菜单"
          tabindex="-1"
          data-menu-zone="more"
          data-testid="file-menu-customize-more-panel"
        >
          <component
            :is="isContextMenu ? ContextMenuPanel : 'div'"
            v-bind="contextPopoverProps('更多菜单')"
            @close="closeMore(true)"
          >
            <header v-if="!isContextMenu" class="mb-2 flex items-center gap-2 px-2 text-sm">
              <h3 class="font-semibold text-primary">更多菜单</h3>
              <span class="text-xs text-secondary">{{ itemsIn('more').length }} 项</span
              ><button
                type="button"
                class="zf-icon-btn zf-icon-btn--sm ml-auto"
                aria-label="关闭更多菜单"
                @click="closeMore(true)"
              >
                <i-lucide-x class="size-4" aria-hidden="true" />
              </button>
            </header>
            <MenuCustomizeZone
              v-bind="zoneProps('more')"
              :presentation="isContextMenu ? 'menu' : 'action-menu'"
              @drag-start="start"
              @expand="expand"
            />
            <p
              v-if="!isContextMenu"
              class="mt-2 border-t border-border-light px-2 pt-2 text-xs text-secondary"
            >
              拖入两个操作之间可调整顺序；拖到「更多」按钮上，可将操作固定收进更多菜单。
            </p>
          </component>
        </aside>
        <aside
          v-show="activeParent && !isMobileContextPreview"
          ref="childPanel"
          class="zf-file-menu-customize__popover zf-file-menu-customize__popover--child"
          :class="{
            'zf-file-menu-customize__popover--context': isContextMenu,
            'zf-file-menu-customize__popover--action-child': !isContextMenu,
          }"
          role="dialog"
          aria-modal="false"
          :aria-label="`${parentLabel}子菜单`"
          tabindex="-1"
          data-testid="file-menu-customize-child-panel"
        >
          <component
            :is="isContextMenu ? ContextMenuPanel : 'div'"
            v-if="!isContextMenu || activeParent"
            v-bind="contextPopoverProps(parentLabel)"
            @close="closeChildren(true)"
          >
            <header v-if="!isContextMenu" class="mb-2 flex items-center gap-2 px-2 text-sm">
              <h3 class="font-semibold text-primary">{{ parentLabel }}</h3>
              <span class="text-xs text-secondary">子菜单</span
              ><button
                type="button"
                class="zf-icon-btn zf-icon-btn--sm ml-auto"
                aria-label="关闭子菜单"
                @click="closeChildren(true)"
              >
                <i-lucide-x class="size-4" aria-hidden="true" />
              </button>
            </header>
            <MenuCustomizeZone
              v-bind="zoneProps('nested')"
              :parent-key="activeParent"
              :presentation="isContextMenu ? 'menu' : 'action-submenu'"
              empty-text="将子项拖到这里"
              @drag-start="start"
            />
            <div v-if="displacedChildren.length" class="mt-2 border-t border-border-light pt-2">
              <h4 class="px-2 pb-1 text-xs text-secondary">已移出的子项</h4>
              <MenuCustomizeRow
                v-for="entry in displacedChildren"
                :key="entry.key"
                :entry="entry"
                :item="catalogMap.get(entry.key)"
                :dragged-key="draggedKey"
                :placement="placementOf(entry)"
                :presentation="isContextMenu ? 'menu' : 'action-submenu'"
                :mobile="isContextMenu ? contextMobile : isMobile"
                @drag-start="start"
              />
            </div>
          </component>
        </aside>
        <canvas
          ref="dragImage"
          width="1"
          height="1"
          class="zf-file-menu-customize__drag-image"
          aria-hidden="true"
        />
        <span ref="dragPreview" class="zf-file-menu-customize__drag-preview" aria-hidden="true" />
        <span ref="dropMarker" class="zf-file-menu-customize__drop-marker" aria-hidden="true" />
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useEventListener, useResizeObserver } from '@vueuse/core'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import MenuCustomizeZone from '~/components/file/MenuCustomizeZone.vue'
import MenuCustomizeRow from '~/components/file/MenuCustomizeRow.vue'
import ContextMenuPanel from '~/components/file/ContextMenuPanel.vue'
import ActionBarButtonContent from '~/components/file/ActionBarButtonContent.vue'
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import IconContextMore from '~icons/mdi/dots-horizontal'
import IconActionBarMore from '~icons/mdi/dots-horizontal-circle'
import IconFile from '~icons/mdi/file-document-outline'
import IconFiles from '~icons/mdi/file-multiple-outline'
import IconFolder from '~icons/mdi/folder-outline'
import useMenuCustomizeDrag from '~/composables/file/useMenuCustomizeDrag'
import useMenuCustomizePopover from '~/composables/file/useMenuCustomizePopover'
import useMenuCustomizeResize from '~/composables/file/useMenuCustomizeResize'
import { actionBarSlotsForWidth } from '~/utils/action-bar-layout'
import { menuSelectionScenes } from '~/utils/menu-selection'
import useStorageConfigStore from '~/stores/storage-config'
import { currentPageWidth } from '~/utils'
import { isMobile } from '~/utils/models/window'
import { useToast } from '~/composables/useToast'
import {
  canDropMenuEntry,
  createMenuEntries,
  defaultMenuPartition,
  entriesToPartition,
  filterMenuEntriesForScene,
  menuEntriesIn,
  moveMenuEntry,
} from '~/utils/menu-customization'
import type {
  FileActionCatalogItem as ActionCatalogItem,
  MenuEditorEntry,
  MenuEditorZone,
  MenuPartition,
  MenuSelectionScene,
  MenuZoneOption,
} from '~/types/action-bar'

const SEPARATOR_PALETTE_KEY = '__separator_palette__'
const FOCUS_MORE_TRIGGER = '__more'
const FOCUS_FIRST_ENTRY = '__first'

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    catalog: ActionCatalogItem[]
    zones: MenuZoneOption[]
    buildPartition: (_catalog: ActionCatalogItem[]) => MenuPartition
    persist: (_partition: MenuPartition) => void
    restore: () => void
    mode?: 'toolbar' | 'contextMenu'
    title?: string
    selectionSummary?: { selected: number; files: number; folders: number }
  }>(),
  {
    mode: 'toolbar',
    title: '自定义菜单',
    selectionSummary: undefined,
  }
)
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
const storageConfigStore = useStorageConfigStore()
const saveDescription = computed(() => {
  const { isLogin, username } = storageConfigStore.loginInfo
  if (isLogin === true) return `保存到用户「${username}」的偏好设置中`
  if (isLogin === false) return '保存到当前浏览器的偏好设置中'
  return undefined
})
const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})
const dialogRef = ref<InstanceType<typeof ZDialog>>()
const editorRoot = ref<HTMLElement>()
const overlayRoot = ref<HTMLElement>()
const menuElements = (selector: string) =>
  [editorRoot.value, overlayRoot.value].flatMap((root) =>
    Array.from(root?.querySelectorAll<HTMLElement>(selector) ?? [])
  )
const barRef = ref<HTMLElement>()
const previewFrame = ref<HTMLElement>()
const isContextMenu = computed(() => props.mode === 'contextMenu')
const resizeEnabled = computed(() => !isContextMenu.value && !isMobile.value)
const {
  previewWidth,
  currentWidth,
  minimumWidth,
  maximumWidth,
  surfaceStyle,
  isResizing,
  startResize,
  resize,
  finishResize,
  cancelResize,
  resetWidth,
  onResizeKeydown,
} = useMenuCustomizeResize(previewFrame, resizeEnabled)
const moreTrigger = ref<HTMLElement>()
const morePanel = ref<HTMLElement>()
const childPanel = ref<HTMLElement>()
const dragImage = ref<HTMLCanvasElement>()
const dragPreview = ref<HTMLElement>()
const dropMarker = ref<HTMLElement>()
const entries = ref<MenuEditorEntry[]>([])
const restoringDefaults = ref(false)
const initial = ref('')
const history = ref<{ entries: MenuEditorEntry[]; restoring: boolean }[]>([])
const moreOpen = ref(false)
const activeParent = ref('')
const selectionScene = ref<MenuSelectionScene | 'all'>('all')
const previewDevice = ref<'desktop' | 'mobile'>(isMobile.value ? 'mobile' : 'desktop')
const contextMobile = computed(() => previewDevice.value === 'mobile')
const isMobileContextPreview = computed(() => isContextMenu.value && contextMobile.value)
const zoneLabel = (zone: string) => props.zones.find((option) => option.value === zone)!.label
const contextPreviewPanel = ref<InstanceType<typeof ContextMenuPanel>>()
const previewScrolls = new Map<string, number>([['primary', 0]])
const sceneOptions = [{ key: 'all' as const, label: '全部场景' }, ...menuSelectionScenes]
const barWidth = ref(0)
const announcement = ref('')
let separatorSequence = 0
const toast = useToast()
const catalogMap = computed(() => new Map(props.catalog.map((item) => [item.key, item])))
const parentLabel = computed(() => catalogMap.value.get(activeParent.value)?.label)
const previewPage = computed(() =>
  activeParent.value ? 'child:' + activeParent.value : moreOpen.value ? 'more' : 'primary'
)
const contextPreviewProps = computed(() => {
  if (!isContextMenu.value) return {}
  const scene = sceneOptions.find((item) => item.key === selectionScene.value)!
  const nested = contextMobile.value && Boolean(activeParent.value || moreOpen.value)
  const title = nested
    ? activeParent.value
      ? parentLabel.value!
      : '更多菜单'
    : selectionScene.value === 'all'
      ? '文件与目录操作'
      : scene.label
  const zone = nested ? (activeParent.value ? 'nested' : 'more') : 'primary'
  const count = itemsIn(zone).filter((entry) => !entry.separator).length
  return {
    title,
    subtitle: scene.label,
    icon: nested
      ? undefined
      : ['singleFolder', 'multipleFolders'].includes(selectionScene.value)
        ? IconFolder
        : ['multipleFiles', 'mixed', 'all'].includes(selectionScene.value)
          ? IconFiles
          : IconFile,
    mobile: contextMobile.value,
    back: nested,
    closable: false,
    footer: count + ' 项操作',
    style: { maxHeight: 'min(640px, 60dvh)' },
    'data-contextmenu-preview-surface': '',
  }
})
const contextPopoverProps = (title: string | undefined) =>
  isContextMenu.value
    ? {
        title: title!,
        child: true,
        footer: '拖动排序，或移至一级菜单与隐藏区',
        style: { maxHeight: 'inherit' },
        'data-contextmenu-preview-surface': '',
      }
    : {}
const formData = computed(() => ({ entries: entries.value, restoring: restoringDefaults.value }))
const hasChanges = computed(() => JSON.stringify(formData.value) !== initial.value)
const visibleEntries = computed(() =>
  filterMenuEntriesForScene(entries.value, props.catalog, selectionScene.value)
)
const capacity = computed(() => {
  if (isContextMenu.value) return undefined
  const slots = actionBarSlotsForWidth(currentPageWidth.value, barWidth.value)
  const primaryCount = visibleEntries.value.filter((entry) => entry.zone === 'primary').length
  const moreNeeded =
    primaryCount > slots || visibleEntries.value.some((entry) => entry.zone === 'more')
  return moreNeeded ? Math.max(slots - 1, 2) : slots
})
const barStyle = computed(() =>
  isContextMenu.value
    ? undefined
    : {
        '--menu-button-width': `${currentPageWidth.value < 768 ? 56 : 64}px`,
      }
)
const itemsIn = (zone: MenuEditorZone) =>
  menuEntriesIn(visibleEntries.value, zone, capacity.value, activeParent.value)
const displacedChildren = computed(() =>
  visibleEntries.value.filter(
    (entry) => entry.parentKey === activeParent.value && entry.zone !== 'nested'
  )
)
const zoneProps = (zone: MenuEditorZone) => ({
  zone,
  entries: itemsIn(zone),
  catalog: props.catalog,
  draggedKey: draggedKey.value,
  activeParent: activeParent.value,
  compact: false,
  mobile: isContextMenu.value ? contextMobile.value : isMobile.value,
})
const labelOf = (key: string) => {
  if (key === SEPARATOR_PALETTE_KEY || entries.value.find((entry) => entry.key === key)?.separator)
    return '分隔线'
  const item = catalogMap.value.get(key)
  if (!item) throw new Error(`找不到菜单操作：${key}`)
  return item.label
}
const commit = (next: MenuEditorEntry[], restoring = false) => {
  if (
    JSON.stringify(next) === JSON.stringify(entries.value) &&
    restoring === restoringDefaults.value
  )
    return
  history.value.push({ entries: entries.value, restoring: restoringDefaults.value })
  entries.value = next
  restoringDefaults.value = restoring
}
const accepts = (key: string, zone: MenuEditorZone, parent?: string) => {
  if (key === SEPARATOR_PALETTE_KEY) return isContextMenu.value && zone === 'primary'
  const entry = entries.value.find((item) => item.key === key)
  return Boolean(entry && canDropMenuEntry(entry, zone, props.catalog, parent))
}
const move = (sourceKey: string, zone: MenuEditorZone, before: string) => {
  if (
    sourceKey === SEPARATOR_PALETTE_KEY ||
    entries.value.find((entry) => entry.key === sourceKey)?.separator
  ) {
    const primary = visibleEntries.value.filter(
      (entry) => entry.zone === 'primary' && entry.key !== sourceKey
    )
    const index = before ? primary.findIndex((entry) => entry.key === before) : primary.length
    if (
      zone !== 'primary' ||
      index <= 0 ||
      index >= primary.length ||
      primary[index - 1].separator ||
      primary[index].separator
    ) {
      toast.warning('分隔线只能放在两个操作之间')
      return ''
    }
  }
  let key = sourceKey
  let current = entries.value
  if (key === SEPARATOR_PALETTE_KEY) {
    do {
      key = `separator:${++separatorSequence}`
    } while (current.some((entry) => entry.key === key) || catalogMap.value.has(key))
    current = [...current, { key, zone: 'primary', separator: true }]
  }
  commit(moveMenuEntry(current, key, zone, before, capacity.value, visibleEntries.value))
  const parent = entries.value.find((entry) => entry.key === key)?.parentKey
  const destination =
    zone === 'nested'
      ? `${parent ? catalogMap.value.get(parent)?.label : ''}子菜单`
      : zoneLabel(zone)
  announcement.value = `${labelOf(key)}已移至${destination}`
  return key
}
const { draggedKey, start, end } = useMenuCustomizeDrag({
  root: editorRoot,
  overlay: overlayRoot,
  preview: dragPreview,
  image: dragImage,
  marker: dropMarker,
  label: labelOf,
  accepts,
  move,
  hover: (element) => {
    if (isMobileContextPreview.value && element.closest('[data-contextmenu-back]')) {
      previewBack()
      return
    }
    const more = element.closest<HTMLElement>('[data-more-trigger]')
    if (more && !moreOpen.value) showMore(more, false)
    const trigger = element.closest<HTMLElement>('[data-sub-trigger]')
    const parent = entries.value.find((entry) => entry.key === draggedKey.value)?.parentKey
    if (trigger && parent && trigger.dataset.subTrigger === parent && activeParent.value !== parent)
      showChildren(parent, trigger.querySelector('button') ?? trigger, false)
  },
})
const morePopover = useMenuCustomizePopover({
  root: editorRoot,
  panel: morePanel,
  isOpen: () => moreOpen.value && !isMobileContextPreview.value,
  contextMenu: () => isContextMenu.value,
  dragging: () => Boolean(draggedKey.value),
  close: (focus) => closeMore(focus),
  related: (target) => Boolean(activeParent.value && childPanel.value?.contains(target)),
})
const childPopover = useMenuCustomizePopover({
  root: editorRoot,
  panel: childPanel,
  isOpen: () => Boolean(activeParent.value) && !isMobileContextPreview.value,
  contextMenu: () => isContextMenu.value,
  dragging: () => Boolean(draggedKey.value),
  close: (focus) => closeChildren(focus),
})
const rememberPreviewScroll = () => {
  if (isMobileContextPreview.value && contextPreviewPanel.value?.scrollElement)
    previewScrolls.set(previewPage.value, contextPreviewPanel.value.scrollElement.scrollTop)
}
const syncPreviewPage = async (reset: boolean, focusKey?: string) => {
  await nextTick()
  if (!isMobileContextPreview.value || !visible.value) return
  const panel = contextPreviewPanel.value
  if (!panel?.element || !panel.scrollElement) return
  const scroll = reset ? 0 : previewScrolls.get(previewPage.value)
  if (scroll === undefined) throw new Error('缺少菜单预览滚动位置：' + previewPage.value)
  panel.scrollElement.scrollTop = scroll
  if (!focusKey) return
  const button =
    focusKey === FOCUS_MORE_TRIGGER
      ? moreTrigger.value
      : focusKey === FOCUS_FIRST_ENTRY
        ? panel.element.querySelector<HTMLElement>('[data-menu-entry] button')
        : panel.element.querySelector<HTMLElement>(
            '[data-menu-entry="' + CSS.escape(focusKey) + '"] button'
          )
  if (button) button.focus({ preventScroll: true })
  else panel.element.focus({ preventScroll: true })
}
const closeChildren = (focus: boolean) => {
  rememberPreviewScroll()
  const key = activeParent.value
  activeParent.value = ''
  void childPopover.dismiss(focus)
  if (isMobileContextPreview.value) void syncPreviewPage(false, focus ? key : undefined)
}
const closeMore = (focus: boolean) => {
  rememberPreviewScroll()
  closeChildren(false)
  moreOpen.value = false
  void morePopover.dismiss(focus)
  if (isMobileContextPreview.value)
    void syncPreviewPage(false, focus ? FOCUS_MORE_TRIGGER : undefined)
}
const showMore = (anchor: HTMLElement, focus = true) => {
  rememberPreviewScroll()
  moreOpen.value = true
  previewScrolls.set('more', 0)
  if (isMobileContextPreview.value)
    void syncPreviewPage(true, focus ? FOCUS_FIRST_ENTRY : undefined)
  else void morePopover.open(anchor, focus)
}
const toggleMore = () => {
  if (moreOpen.value) closeMore(true)
  else if (moreTrigger.value) showMore(moreTrigger.value)
}
const showChildren = (key: string, anchor: HTMLElement, focus = true) => {
  const inMore = isMobileContextPreview.value
    ? anchor.closest<HTMLElement>('[data-menu-zone]')?.dataset.menuZone === 'more'
    : morePanel.value?.contains(anchor)
  if (moreOpen.value && !inMore) closeMore(false)
  rememberPreviewScroll()
  activeParent.value = key
  previewScrolls.set('child:' + key, 0)
  if (isMobileContextPreview.value)
    void syncPreviewPage(true, focus ? FOCUS_FIRST_ENTRY : undefined)
  else void childPopover.open(anchor, focus)
}
const previewBack = () => {
  if (activeParent.value) closeChildren(!draggedKey.value)
  else closeMore(!draggedKey.value)
}
const expand = (key: string, event: MouseEvent) => {
  if (!props.catalog.some((item) => item.parentKey === key)) return
  if (activeParent.value === key) closeChildren(true)
  else showChildren(key, event.currentTarget as HTMLElement)
}
const placementOf = (entry: MenuEditorEntry) => {
  const zone = itemsIn('more').some((item) => item.key === entry.key) ? 'more' : entry.zone
  return zoneLabel(zone)
}
const removeSeparator = (key: string) => {
  commit(entries.value.filter((entry) => entry.key !== key))
  announcement.value = '分隔线已移除'
}
const undo = () => {
  const previous = history.value.pop()
  if (!previous) return
  end()
  entries.value = previous.entries
  restoringDefaults.value = previous.restoring
  announcement.value = '已撤销上一步调整'
}
const restoreDraft = () => {
  end()
  closeMore(false)
  commit(
    createMenuEntries(defaultMenuPartition(props.catalog), props.catalog, isContextMenu.value),
    true
  )
}
const save = () => {
  if (restoringDefaults.value) props.restore()
  else props.persist(entriesToPartition(entries.value))
  visible.value = false
  toast.success(isContextMenu.value ? '右键菜单已更新' : '操作栏已更新')
}
watch(
  visible,
  async (value) => {
    end()
    closeMore(false)
    if (!value) return
    previewDevice.value = isMobile.value ? 'mobile' : 'desktop'
    previewScrolls.clear()
    previewScrolls.set('primary', 0)
    resetWidth()
    selectionScene.value = 'all'
    entries.value = createMenuEntries(
      props.buildPartition(props.catalog),
      props.catalog,
      isContextMenu.value
    )
    separatorSequence = Math.max(
      0,
      ...entries.value
        .filter((entry) => entry.separator)
        .map((entry) => Number(entry.key.split(':')[1]))
    )
    restoringDefaults.value = false
    history.value = []
    initial.value = JSON.stringify(formData.value)
    await nextTick()
    dialogRef.value?.resetFormSnapshot()
  },
  { immediate: true }
)
watch(selectionScene, () => {
  end()
  closeMore(false)
})
watch(previewDevice, () => {
  end()
  closeMore(false)
})
watch(entries, async () => {
  await morePopover.refresh()
  if (isMobileContextPreview.value) return
  if (!activeParent.value) return
  if (childPopover.hasAnchor()) {
    await childPopover.refresh()
    return
  }
  const anchor = menuElements('[data-sub-trigger]').find(
    (element) =>
      element.dataset.subTrigger === activeParent.value && element.getClientRects().length
  )
  if (anchor) void childPopover.open(anchor.querySelector('button') ?? anchor, false)
  else closeChildren(false)
})
useResizeObserver(barRef, ([entry]) => {
  barWidth.value = entry.contentRect.width + 32
  void morePopover.refresh()
  void childPopover.refresh()
})
useEventListener(
  document,
  'keydown',
  (event) => {
    if (!visible.value || event.key !== 'Escape') return
    if (!draggedKey.value && !activeParent.value && !moreOpen.value && !isResizing.value) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (isResizing.value) cancelResize()
    else if (draggedKey.value) end()
    else if (activeParent.value) closeChildren(true)
    else closeMore(true)
  },
  { capture: true }
)
</script>

<style scoped>
.zf-file-menu-customize {
  @apply flex min-w-0 flex-col gap-5;
}
.zf-file-menu-customize__scene:hover {
  background-color: color-mix(in srgb, var(--el-bg-color-overlay) 72%, transparent);
}
.zf-file-menu-customize__layout {
  @apply min-w-0;
}
.zf-file-menu-customize__layout--context {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 28px;
}
.zf-file-menu-customize__stage {
  @apply p-4;
}
.zf-file-menu-customize__stage--context {
  @apply p-0;
}
.zf-file-menu-customize__surface {
  @apply rounded-zf-md border border-border-light bg-overlay p-1 shadow-lg;
}
.zf-file-menu-customize__preview-frame--bar {
  @apply relative mx-auto w-full;
  max-width: 600px;
}
.zf-file-menu-customize__surface--bar {
  @apply zf-glass w-full rounded-zf-xl px-4 py-3 shadow-2xl dark:shadow-black/40;
  max-width: 600px;
}
.zf-file-menu-customize__more {
  @apply shrink-0;
}
.zf-file-menu-customize__more--expanded {
  @apply bg-zf-hover;
}
.zf-file-menu-customize__more--bar {
  @apply flex flex-col items-center gap-1.5 rounded-zf-sm border-none bg-transparent p-0 text-sm leading-none text-regular focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
  width: var(--menu-button-width);
}
.zf-file-menu-customize__more:not(.zf-file-menu-customize__more--bar) {
  @apply leading-snug;
  min-height: 36px;
}
.zf-file-menu-customize__more--mobile {
  @apply px-3 py-2.5;
  min-height: 44px;
  font-size: 15px;
}
.zf-file-menu-customize__popover {
  @apply fixed overflow-y-auto overflow-x-hidden rounded-zf-md border border-border-light bg-overlay p-2 shadow-lg;
  width: 280px;
  visibility: hidden;
  z-index: 8;
}
.zf-file-menu-customize__popover--child {
  z-index: 9;
}
.zf-file-menu-customize__popover--action-more {
  @apply rounded-zf-xl;
  width: 240px;
  box-shadow: var(--el-box-shadow-light);
}
.zf-file-menu-customize__popover--action-child {
  @apply rounded-zf-xl;
  width: 220px;
  box-shadow: var(--el-box-shadow-light);
}
.zf-file-menu-customize__popover--context {
  @apply overflow-visible border-0 bg-transparent p-0 shadow-none;
  width: 260px;
  max-width: calc(100vw - 16px);
}
.zf-file-menu-customize__zone[data-drop-active],
.zf-file-menu-customize__popover[data-drop-active] {
  @apply outline outline-2 outline-zp;
  outline-offset: 3px;
  background-color: var(--el-color-primary-light-9);
}
.zf-file-menu-customize__drag-image {
  position: fixed;
  top: 0;
  left: 0;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.zf-file-menu-customize__drag-preview {
  @apply fixed max-w-40 truncate rounded-zf-sm border border-zp bg-overlay px-2.5 py-1 text-xs text-zp shadow-sm;
  top: 0;
  left: 0;
  visibility: hidden;
  pointer-events: none;
  transition: none;
  animation: none;
  z-index: 11;
}
.zf-file-menu-customize__drop-marker {
  @apply fixed rounded-sm bg-zp;
  visibility: hidden;
  pointer-events: none;
  z-index: 10;
}
@media (max-width: 767px) {
  .zf-file-menu-customize__layout--context {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
  .zf-file-menu-customize__stage {
    @apply p-0;
  }
}
</style>
