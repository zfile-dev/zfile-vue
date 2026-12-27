<template>
  <!-- 外层 Transition 需要稳定根节点，否则错误占位切回表格时可能停留在透明态。 -->
  <div ref="fileViewRootRef" class="zf-file-view__root">
    <FileErrorState
      v-if="!props.shareMode && errorState"
      :icon="errorState.icon"
      :title="errorState.title"
      :description="errorState.description"
      :detail="errorState.detail"
      :actions="errorState.actions"
    />
    <FileEmptyState v-else-if="!props.shareMode && noAvailableStorage" v-bind="emptyProps" />
    <FileEmptyState
      v-else-if="
        !props.shareMode &&
        !skeletonLoading &&
        !fileListLoading &&
        !fileDataStore.imgMode &&
        !searchListActive &&
        fileDataStore.fileList.length === 0
      "
      v-bind="emptyProps"
      @upload="openUploadDialog"
      @new-folder="newFolder()"
      @new-file="newFile()"
      @action="onEmptyAction"
      @chip="onEmptyChip"
    />
    <el-table
      v-else-if="!fileDataStore.imgMode"
      id="ListTable"
      ref="fileTable"
      v-loading="basicLoading || refreshPill"
      :data-file-loaded="fileDataStore.fileList.length"
      data-file-list-table
      :size="storageConfigStore.globalConfig?.tableSize as any"
      empty-text=""
      :row-class-name="tableRowClassNameWrapper"
      :row-key="fileRowKey"
      :class="[
        { 'zf-file-table--empty': fileDataStore.fileList.length === 0 },
        { 'zf-file-table--only-back': onlyBackRow },
        { 'zf-file-list--light': shareMode && enableListAnimation },
        { 'zf-file-list--stagger': enableEntranceStagger },
        { 'zf-file-table--fade': !shareMode && enableListAnimation },
        { 'zf-file-table--root': isStorageRoot },
        { 'zf-file-view--refreshing': refreshDim },
      ]"
      :span-method="groupSpanMethod"
      :style="[fileListAnimationStyle, tableGutterStyle, windowStyle]"
      :data="skeletonLoading ? skeletonData : visible.items"
      @sort-change="sortChangeMethod"
      @row-click="tableClickRowWrapper"
      @row-dblclick="tableDbClickRowWrapper"
      @cell-mouse-enter="tableHoverRowWrapper"
      @cell-mouse-leave="tableLeaveRowWrapper"
      @row-contextmenu="rowContextMenuWrapper"
    >
      <template #empty>
        <div v-show="!fileListLoading">
          <FileEmptyState
            v-bind="emptyProps"
            @upload="openUploadDialog"
            @new-folder="newFolder()"
            @new-file="newFile()"
            @action="onEmptyAction"
            @chip="onEmptyChip"
          />
        </div>
      </template>

      <el-table-column
        class-name="zf-file-table__col-selection el-table-column--selection"
        column-key="selection"
        :width="selectionColPx"
        :resizable="false"
      >
        <template #header>
          <span
            v-if="isStorageRoot"
            class="zf-file-table__root-marker relative size-3.5 text-secondary"
          >
            <i-lucide-hash aria-label="序号" />
          </span>
          <el-checkbox
            v-else
            aria-label="全选"
            :size="storageConfigStore.globalConfig?.tableSize as any"
            :disabled="skeletonLoading || !visibleSelectableRows.length"
            :model-value="allVisibleSelected"
            :indeterminate="selectedVisibleCount > 0 && !allVisibleSelected"
            @change="toggleAllSelection"
          />
        </template>
        <template #default="{ row, $index }">
          <span
            v-if="isStorageRoot"
            class="flex w-3.5 items-center justify-center text-xs tabular-nums text-secondary"
          >
            {{ skeletonLoading ? '' : storageNumbers[visible.start + $index] }}
          </span>
          <FileRowCheckbox
            v-else-if="!isGroupHeaderRow(row)"
            :row="row"
            :disabled="!checkSelectable(row)"
            :size="storageConfigStore.globalConfig?.tableSize as any"
            @toggle="toggleRowSelection(asFileItem(row))"
          />
        </template>
      </el-table-column>

      <el-table-column
        prop="name"
        :label="nameLabel"
        sortable="custom"
        class-name="zf-file-table__col-name"
        label-class-name="table-header-left"
        :min-width="nameColMinWidth"
      >
        <template #header>
          <i-heroicons-document-text />
          <span>{{ nameLabel }}</span>
        </template>
        <template #default="scope">
          <div v-if="skeletonLoading">
            <el-skeleton animated>
              <template #template>
                <el-skeleton-item variant="rect" class="zf-file-table__skeleton-icon" />
                <el-skeleton-item
                  variant="text"
                  class="zf-file-table__skeleton-name"
                  :style="{ width: skeletonNameWidth(scope.$index) }"
                />
              </template>
            </el-skeleton>
          </div>
          <div
            v-else-if="isGroupHeaderRow(scope.row)"
            :ref="(element) => bindTableRowElement(element, scope.row)"
            class="w-full"
            @click.stop
          >
            <FileGroupHeader
              :title="scope.row.__groupLabel"
              :count="scope.row.__groupCount"
              :is-expanded="!scope.row.__collapsed"
              @toggle="toggleGroup(scope.row.__groupKey)"
            />
          </div>
          <div
            v-else
            :ref="(element) => bindTableRowElement(element, scope.row)"
            class="zf-file-table__name-cell flex items-center"
            :data-file-type="scope.row.type"
            :data-file-name="scope.row.name"
            :data-path="scope.row.path"
            :data-file-locate-target="isLocateRow(scope.row) ? '' : undefined"
          >
            <FileOpeningSpinner
              v-if="isNavigationTarget(scope.row)"
              class="zf-file-table__type-icon shrink-0"
            />
            <FileThumbnail
              v-else
              :file-name="scope.row.displayName || scope.row.name"
              :name="'file-type-' + scope.row.icon"
              :src="scope.row.thumbnailUrl"
              class="zf-file-table__type-icon shrink-0"
            />
            <div class="min-w-0 flex-1">
              <div class="flex min-w-0 items-center gap-1">
                <button
                  v-if="scope.row.type === 'ROOT'"
                  type="button"
                  class="min-w-0 truncate text-left font-medium text-regular hover:text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                  :aria-label="'进入' + (scope.row.displayName || scope.row.name)"
                  @keydown.enter.stop.prevent="tableClickRow(scope.row)"
                  @keydown.space.stop.prevent="tableClickRow(scope.row)"
                >
                  {{ scope.row.displayName || scope.row.name }}
                </button>
                <FileDisplayName
                  v-else
                  class="zf-file-table__filename"
                  :class="{ 'zf-file-table__filename--label': scope.row.type !== 'FILE' }"
                  :name="scope.row.displayName || scope.row.name"
                  :preserve-tail="scope.row.type === 'FILE'"
                  :compact-name="compactNames?.get(scope.row.displayName || scope.row.name)"
                  :keyword="searchHighlightKeyword"
                />
                <FolderPasswordBadge
                  v-if="scope.row.passwordProtected"
                  :item="scope.row"
                  :share-mode="shareMode"
                  class="shrink-0"
                />
                <FavoriteStar
                  v-if="
                    compactRows &&
                    !shareMode &&
                    storageConfigStore.favoriteEnabled &&
                    favorite.canFavorite(scope.row)
                  "
                  :favorited="favorite.isRowFavorited(scope.row)"
                  class="zf-file-table__name-cell-star zf-file-table__name-cell-star--inline"
                  @toggle="favorite.toggleFavorite(scope.row)"
                />
              </div>
              <div
                v-if="compactRows && (scope.row.type === 'FILE' || scope.row.type === 'FOLDER')"
                class="mt-0.5 text-xs text-secondary"
              >
                <span v-if="scope.row.type === 'FOLDER'">文件夹</span>
                <span v-else> 文件 · {{ fileSizeFilter(scope.row, null, scope.row.size) }} </span>
              </div>
              <button
                v-if="showSearchResult && scope.row.path && scope.row.type !== 'BACK'"
                type="button"
                class="zf-file-table__search-path"
                :title="`打开所在目录：${formatPathForDisplay(scope.row.path)}`"
                @mousedown.stop
                @dblclick.stop
                @click.stop="navigateToDirectory(scope.row)"
              >
                <i-lucide-folder class="h-3 w-3 shrink-0" aria-hidden="true" />
                <span class="min-w-0 truncate">{{ formatPathForDisplay(scope.row.path) }}</span>
              </button>
            </div>
            <FavoriteStar
              v-if="
                !compactRows &&
                !shareMode &&
                storageConfigStore.favoriteEnabled &&
                favorite.canFavorite(scope.row)
              "
              :favorited="favorite.isRowFavorited(scope.row)"
              class="zf-file-table__name-cell-star ml-2"
              @toggle="favorite.toggleFavorite(scope.row)"
            />
            <i-heroicons-chevron-right
              v-if="isStorageRoot"
              class="ml-auto h-4 w-4 shrink-0 text-secondary"
              aria-hidden="true"
            />
            <button
              v-if="
                (compactRows || touchNavigation) &&
                !isStorageRoot &&
                contextMenuEnabled &&
                scope.row.type !== 'BACK' &&
                scope.row.type !== 'ROOT'
              "
              type="button"
              class="zf-file-table__more ml-1 inline-flex size-11 shrink-0 items-center justify-center rounded-zf-md text-secondary hover:bg-zf-hover hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
              :aria-label="'打开' + (scope.row.displayName || scope.row.name) + '的操作菜单'"
              aria-haspopup="dialog"
              data-testid="file-row-more"
              @mousedown.stop
              @dblclick.stop
              @click.stop="showFileMenu(scope.row, null, $event)"
            >
              <IconMore class="size-5" aria-hidden="true" />
            </button>
          </div>
        </template>
      </el-table-column>

      <el-table-column
        v-if="!compactRows && !isStorageRoot"
        prop="time"
        label="修改时间"
        sortable="custom"
        class-name="zf-file-table__col-time"
        :width="timeColWidth"
      >
        <template #header>
          <i-heroicons-calendar-days />
          <span>修改时间</span>
        </template>
        <template #default="scope">
          <div v-if="skeletonLoading">
            <el-skeleton animated>
              <template #template>
                <el-skeleton-item variant="text" class="zf-file-table__skeleton-time" />
              </template>
            </el-skeleton>
          </div>
          <div v-else-if="!isGroupHeaderRow(scope.row)">
            {{ scope.row.time }}
          </div>
        </template>
      </el-table-column>

      <el-table-column
        v-if="!compactRows && !isStorageRoot"
        prop="size"
        label="大小"
        class-name="zf-file-table__col-size"
        sortable="custom"
        :width="sizeColWithGutterPx"
        :min-width="sizeColWithGutterPx"
      >
        <template #header>
          <i-heroicons-circle-stack />
          <span>大小</span>
        </template>
        <template #default="scope">
          <div v-if="skeletonLoading">
            <el-skeleton animated>
              <template #template>
                <el-skeleton-item
                  variant="text"
                  class="zf-file-table__skeleton-size"
                  :style="{ width: skeletonSizeWidth(scope.$index) }"
                />
              </template>
            </el-skeleton>
          </div>
          <div v-else-if="!isGroupHeaderRow(scope.row)">
            {{ fileSizeFilter(scope.row, null, scope.row.size) }}
          </div>
        </template>
      </el-table-column>

      <template #append>
        <FileEmptyState
          v-if="onlyBackRow"
          compact
          v-bind="emptyProps"
          @upload="openUploadDialog"
          @new-folder="newFolder()"
          @new-file="newFile()"
          @action="onEmptyAction"
          @chip="onEmptyChip"
        />
        <LoadMoreFile v-show="skeletonLoading !== true && basicLoading !== true" />
        <div
          class="zf-file-table__audio-spacer"
          :style="{ height: uiLayout.fileListOffset + 'px' }"
          data-file-list-end="top"
          aria-hidden="true"
        ></div>
      </template>
    </el-table>
  </div>
</template>

<script setup lang="ts">
import { touchNavigation } from '~/utils/models/window'
import { ElTableColumn as TableColumn } from 'element-plus'
import '~/assets/table-animation.scss'

import { concatPathAndEncodeAll, fileSizeFilter, formatPathForDisplay, isMobile } from '~/utils'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import { distinguishFileNames } from '~/utils/file-display-name'
const fileDataStore = useFileDataStore()
const compactNames = computed(() =>
  compactRows.value ? distinguishFileNames(fileDataStore.fileList) : undefined
)

import useFileSearch from '~/composables/file/useFileSearch'
const { showSearchResult, suspendSearch, searchResultKeyword } = useFileSearch()
const searchListActive = computed(() => showSearchResult.value)
const searchHighlightKeyword = computed(() =>
  showSearchResult.value ? searchResultKeyword.value : ''
)

const router = useRouter()

import useUiLayoutStore from '~/stores/ui-layout'
import FileRowCheckbox from './FileRowCheckbox.vue'
const uiLayout = useUiLayoutStore()

import FileGroupHeader from '~/components/file/FileGroupHeader.vue'
import FileDisplayName from '~/components/file/view/FileDisplayName.vue'
import FileThumbnail from '~/components/file/FileThumbnail.vue'
import FileOpeningSpinner from '~/components/file/view/FileOpeningSpinner.vue'
import FolderPasswordBadge from '~/components/file/view/FolderPasswordBadge.vue'
import FavoriteStar from '~/components/file/view/FavoriteStar.vue'
import IconMore from '~icons/mdi/dots-horizontal'
import useFileInteractionConfig from '~/composables/file/useFileInteractionConfig'
import useFileGrouping, { isGroupHeaderRow } from '~/composables/file/useFileGrouping'
import type { TableRenderRow } from '~/composables/file/grouping/types'
import useFavorite from '~/composables/file/useFavorite'
import useFileLocate, { setLocateReveal } from '~/composables/file/useFileLocate'
import { useFileGrid } from '~/composables/file/useFileViewport'
import {
  getTableScrollContent,
  isElementPlusTableScrollbarTarget,
} from '~/utils/element-plus-table'
import useSetting from '~/composables/header/useSetting'
import useRouterData from '~/composables/useRouterData'

const favorite = useFavorite()
const { contextMenuEnabled } = useFileInteractionConfig()
const { isLocateRow } = useFileLocate()

const { zfileSettingCache } = useSetting()
const { storageKey, currentPath } = useRouterData()

const navigateToDirectory = (row: { path?: string; name?: string; type?: string }) => {
  if (!row.path) return
  suspendSearch()
  router.push({
    path: concatPathAndEncodeAll('/', storageKey.value, row.path),
    query: row.name ? { locate: row.name, locateType: row.type } : undefined,
  })
}

const groupingSetting = computed(() => zfileSettingCache.value?.grouping)

const { grouped, toggleGroup, revealItem } = useFileGrouping({
  sourceList: computed(() => fileDataStore.fileList),
  viewType: 'table',
  setting: groupingSetting,
  storageKey,
  currentPath,
})

import useFileData from '~/composables/file/useFileData'
const { sortChangeMethod: defaultSortChangeMethod, skeletonData } = useFileData()

import useStorageConfigStore from '~/stores/storage-config'
const storageConfigStore = useStorageConfigStore()

import useFileLoading from '~/composables/file/useFileLoading'
const { basicLoading, skeletonLoading, loading, refreshDim, refreshPill, isNavigationTarget } =
  useFileLoading()

const SKELETON_NAME_WIDTHS = [46, 30, 58, 38, 64, 42, 34, 52, 60, 36, 48, 40]
const skeletonNameWidth = (index: number) =>
  `${SKELETON_NAME_WIDTHS[index % SKELETON_NAME_WIDTHS.length]}%`
const skeletonSizeWidth = (index: number) => `${36 + ((index * 13) % 28)}%`

import useFileSelect, { asFileItem, selectionKey } from '~/composables/file/useFileSelect'
const {
  checkSelectable,
  selectRows,
  selectedKeys,
  toggleRowSelection,
  toggleAllSelection,
  retainVisibleSelection,
  clearSelection,
  tableRowClassName,
} = useFileSelect()

const fileViewRootRef = ref<HTMLElement | null>(null)
const { width: tableWidth } = useElementSize(fileViewRootRef)
const compactRows = computed(
  () => isMobile.value || (tableWidth.value > 0 && tableWidth.value < 700)
)

const blankClickIgnoreSelector = [
  '[data-file-item]',
  'thead',
  'button',
  'a',
  'input',
  'textarea',
  'select',
  '[role="button"]',
  '[contenteditable="true"]',
].join(', ')

const blankClickSurface = computed<HTMLElement | null>(() => {
  const viewRoot = fileViewRootRef.value
  const surface = viewRoot?.closest('[data-file-surface]')
  return surface instanceof HTMLElement ? surface : viewRoot
})

const isBlankAreaTarget = (target: EventTarget | null) => {
  const viewRoot = fileViewRootRef.value
  if (!(target instanceof Element) || !viewRoot) {
    return false
  }

  if (target.closest(blankClickIgnoreSelector) || isElementPlusTableScrollbarTarget(target)) {
    return false
  }

  const viewParent = viewRoot.parentElement
  return viewRoot.contains(target) || target === blankClickSurface.value || target === viewParent
}

let blankPointerStart: { x: number; y: number } | null = null

const handleBlankAreaMouseDown = (event: MouseEvent) => {
  if (event.button !== 0 || !isBlankAreaTarget(event.target)) {
    blankPointerStart = null
    return
  }

  blankPointerStart = { x: event.clientX, y: event.clientY }
}

const handleBlankAreaMouseUp = (event: MouseEvent) => {
  const pointerStart = blankPointerStart
  blankPointerStart = null

  if (
    !pointerStart ||
    event.button !== 0 ||
    selectRows.value.length === 0 ||
    basicLoading.value ||
    skeletonLoading.value ||
    !isBlankAreaTarget(event.target)
  ) {
    return
  }

  const movedDistance = Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y)
  if (movedDistance < 5) {
    clearSelection()
  }
}

useEventListener(blankClickSurface, 'mousedown', handleBlankAreaMouseDown)
useEventListener(window, 'mouseup', handleBlankAreaMouseUp)

const props = defineProps({
  shareMode: { type: Boolean, default: false },
  gutter: { type: Number, default: 8 },
})

const SELECTION_CONTENT_PX = 28
const SIZE_CELL_END_PX = 20

const selectionColPx = computed(() => props.gutter + SELECTION_CONTENT_PX)
const sizeCellEndPx = computed(() => Math.max(props.gutter, SIZE_CELL_END_PX))
const tableGutterStyle = computed(() => ({
  '--zf-table-gutter': `${props.gutter}px`,
  '--zf-table-end-gutter': `${sizeCellEndPx.value}px`,
}))

import useFileEmptyState from '~/composables/file/useFileEmptyState'
const { noAvailableStorage, fileListLoading, emptyProps, onEmptyAction, onEmptyChip } =
  useFileEmptyState({
    shareMode: props.shareMode,
  })

import useFileViewError from '~/composables/file/useFileViewError'
import FileErrorState from '~/components/file/view/FileErrorState.vue'
const { errorState } = useFileViewError()

const onlyBackRow = computed(() => {
  const list = fileDataStore.fileList
  if (list.length === 0) return false
  return list.every((item) => item.type === 'BACK')
})

import useShareData from '~/composables/share/useShareData'
const { sortShareChangeMethod } = useShareData()

const sortChangeMethod = props.shareMode ? sortShareChangeMethod : defaultSortChangeMethod

import useFileUpload from '~/composables/file/upload/useFileUpload'
import useFileOperator from '~/composables/file/useFileOperator'
const { openUploadDialog } = useFileUpload()
const { newFolder, newFile } = useFileOperator()

const visibleSelectableRows = computed(() => {
  const sourceRows = groupingSetting.value?.enabled
    ? grouped.value.visibleItems
    : fileDataStore.fileList
  return sourceRows.filter(checkSelectable)
})

watch(visibleSelectableRows, retainVisibleSelection)

import useTableOperator from '~/composables/file/useTableOperator'
import useShareTableOperator from '~/composables/file/useShareTableOperator'
const { tableClickRow, tableDbClickRow, tableHoverRow, tableLeaveRow } = props.shareMode
  ? useShareTableOperator({
      viewType: 'table',
      getSelectableRows: () => visibleSelectableRows.value,
    })
  : useTableOperator({
      viewType: 'table',
      getSelectableRows: () => visibleSelectableRows.value,
    })

import useFileContextMenu from '~/composables/file/useFileContextMenu'
const { showFileMenu } = useFileContextMenu()

import useFileListAnimation from '~/composables/file/useFileListAnimation'
const { fileListAnimationStyle, enableListAnimation, enableEntranceStagger } = useFileListAnimation(
  {
    inPlace: !props.shareMode,
    fileListLengthRef: computed(() => fileDataStore.fileList.length),
    loadingRef: loading,
    skeletonLoadingRef: skeletonLoading,
  }
)

const nameColMinWidth = computed(() => (!compactRows.value ? 260 : 100))

const sizeColPx = computed(() => {
  switch (storageConfigStore.globalConfig?.tableSize) {
    case 'small':
      return 104
    case 'large':
      return 128
    default:
      return 112
  }
})

const sizeColWithGutterPx = computed(() => sizeColPx.value + sizeCellEndPx.value - SIZE_CELL_END_PX)

const timeColWidth = computed(() => {
  switch (storageConfigStore.globalConfig?.tableSize) {
    case 'small':
      return 150
    case 'large':
      return 190
    default:
      return 170
  }
})

const tableData = computed(() => {
  if (!groupingSetting.value?.enabled) return fileDataStore.fileList
  if (fileDataStore.fileList.length === 0) return []
  if (onlyBackRow.value) return fileDataStore.fileList
  return grouped.value.tableRows
})

const fileTable = shallowRef<{ $el: HTMLElement; doLayout: () => void } | null>(null)
const tableContent = shallowRef<HTMLElement | null>(null)
watch(
  fileTable,
  (table) => {
    tableContent.value = table ? getTableScrollContent(table.$el) : null
  },
  { flush: 'post' }
)
const { visible, reveal } = useFileGrid(
  tableContent,
  () => (skeletonLoading.value ? [] : tableData.value),
  46,
  'table',
  () => fileDataStore.fileListSource
)
const windowStyle = computed(() => ({
  '--zf-table-before': visible.value.before + 'px',
  '--zf-table-after': visible.value.after + 'px',
}))

// 路由先于新列表切换，加载期间旧内容仍需保留原来的列。
const listedStorage = ref(storageKey.value)
watch(
  () => fileDataStore.fileListSource,
  () => {
    listedStorage.value = storageKey.value
  }
)
const isStorageRoot = computed(() => {
  if (props.shareMode) return false
  if (skeletonLoading.value) return !storageKey.value
  return (
    !listedStorage.value &&
    fileDataStore.fileList.length > 0 &&
    fileDataStore.fileList.every((item) => item.type === 'ROOT' || item.type === 'BACK')
  )
})

const storageNumbers = computed(() => {
  let index = 0
  return tableData.value.map((row) => {
    if (isGroupHeaderRow(row) || row.type === 'BACK') return ''
    return ++index
  })
})

// 表格默认延后重算列宽，增删时间和大小列时会短暂拉宽首列。
watch(isStorageRoot, async () => {
  await nextTick()
  fileTable.value?.doLayout()
})

const nameLabel = computed(() => (props.shareMode ? '文件名' : '名称'))

const fileRowKey = (row: any): string => {
  if (skeletonLoading.value) return `skeleton-${skeletonData.indexOf(row)}`
  if (row.__groupHeader) return JSON.stringify(['group', row.__groupKey])
  return JSON.stringify(['file', row.type, row.path || '', row.name])
}

const groupSpanMethod = ({ row, columnIndex }: { row: any; columnIndex: number }) => {
  if (row.__groupHeader) {
    if (columnIndex === 0) return [0, 0]
    if (columnIndex === 1) return [1, 10]
    return [0, 0]
  }
}

const forFileRow =
  <Args extends unknown[]>(handler: (row: FileListItem, ...args: Args) => void) =>
  (row: TableRenderRow, ...args: Args) => {
    if (isGroupHeaderRow(row)) return
    handler(row, ...args)
  }

// 行重新渲染时补回选中类。选择变化由 FileRowCheckbox 更新，不让整张表订阅选中集合。
let selectionSnapshot = selectedKeys.value
watch(selectedKeys, (keys) => {
  selectionSnapshot = keys
})

const tableRowClassNameWrapper = ({ row, rowIndex }: { row: TableRenderRow; rowIndex: number }) => {
  if (isGroupHeaderRow(row)) return 'group-header-row'
  const base = tableRowClassName({ row: asFileItem(row), rowIndex: visible.value.start + rowIndex })
  return selectionSnapshot.has(selectionKey(row)) ? base + ' select-row' : base
}

const bindTableRowElement = (element: unknown, row: TableRenderRow) => {
  if (!(element instanceof HTMLElement)) {
    return
  }

  const rowElement = element.closest<HTMLElement>('tr')
  if (rowElement) {
    const kind = isGroupHeaderRow(row) ? 'group' : 'file'
    if (rowElement.dataset.fileItem !== kind) rowElement.dataset.fileItem = kind
    if (!isGroupHeaderRow(row) && rowElement.dataset.fileType !== row.type)
      rowElement.dataset.fileType = row.type
  }
}

const tableClickRowWrapper = (
  row: TableRenderRow,
  column: { columnKey?: string } | null,
  event: MouseEvent
) => {
  if (isGroupHeaderRow(row)) {
    toggleGroup(row.__groupKey)
    return
  }
  tableClickRow(row, event, !isStorageRoot.value && column?.columnKey === 'selection')
}

const tableDbClickRowWrapper = forFileRow(tableDbClickRow)
const rowContextMenuWrapper = forFileRow(showFileMenu)
const tableHoverRowWrapper = forFileRow(tableHoverRow)
const tableLeaveRowWrapper = forFileRow(tableLeaveRow)

// 表头和每行直接读取同一份选择状态，避免逐行回写表格触发重复计算。
const selectableKeys = computed(() => new Set(visibleSelectableRows.value.map(selectionKey)))
const selectedVisibleCount = computed(() => {
  if (skeletonLoading.value || !selectRows.value.length) return 0
  let count = 0
  for (const key of selectedKeys.value) if (selectableKeys.value.has(key)) count++
  return count
})
const allVisibleSelected = computed(
  () =>
    selectedVisibleCount.value > 0 &&
    selectedVisibleCount.value === visibleSelectableRows.value.length
)

onMounted(() =>
  setLocateReveal((name, type) => {
    revealItem(name, type)
    void reveal(name, type)
  })
)
onBeforeUnmount(() => setLocateReveal(null))

const ElTableColumn = TableColumn<TableRenderRow>
</script>

<style scoped lang="scss">
@media (pointer: coarse) {
  .zf-file-view__root {
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .zf-file-table--fade {
    :deep(.el-table__body-wrapper),
    :deep(.el-table__header .zf-file-table__col-selection .cell),
    :deep(.el-table__header .zf-file-table__col-time .cell),
    :deep(.el-table__header .zf-file-table__col-size .cell) {
      animation: zf-directory-fade var(--zfile-file-list-duration, 140ms) ease-out;
    }
  }

  // 返回首页时可能同步替换列表，切换动画名让浏览器重新播放淡入。
  .zf-file-table--fade.zf-file-table--root :deep(.el-table__body-wrapper) {
    animation-name: zf-storage-fade;
  }
}

@keyframes zf-directory-fade {
  from {
    opacity: 0;
  }
}

@keyframes zf-storage-fade {
  from {
    opacity: 0;
  }
}

#ListTable {
  @apply h-full;
  --el-table-header-bg-color: var(--zf-tile-bg);
  --el-table-row-hover-bg-color: var(--zf-hover-bg);

  :deep(.el-table__body-wrapper .el-scrollbar__view) {
    padding-block: var(--zf-table-before) var(--zf-table-after);
    overflow-anchor: none;
  }

  :deep(.el-table__header .cell) {
    @apply text-xs font-medium text-regular;
    -webkit-font-smoothing: auto;
    -moz-osx-font-smoothing: auto;
  }

  :deep(.el-table__body .el-table__cell) {
    height: 46px;
  }

  :deep(.el-table__cell .cell) {
    @apply px-3;
  }

  .zf-file-table__root-marker svg {
    @apply absolute inset-0 m-0 size-full;
  }

  :deep(.zf-file-table__col-selection .cell) {
    @apply pr-2;
    padding-left: var(--zf-table-gutter);
  }

  :deep(.zf-file-table__col-name .cell) {
    @apply pl-1;
  }

  // 箭头右侧比画廊图标多留白 4px，按可见轮廓右对齐。
  &.zf-file-table--root :deep(.zf-file-table__col-name .cell) {
    padding-right: calc(var(--zf-table-gutter) + 0.25rem);
  }

  :deep(.zf-file-table__col-time),
  :deep(.zf-file-table__col-size) {
    @apply text-xs tabular-nums text-secondary;
  }

  :deep(.zf-file-table__col-size .cell) {
    @apply text-right;
    padding-right: var(--zf-table-end-gutter);
  }

  // Element Plus 的排序箭头宽 10px，居中在 24px 的按钮内。
  :deep(.el-table__body .zf-file-table__col-size .cell) {
    @apply pl-1;
    padding-right: calc(var(--zf-table-end-gutter) + 7px);
  }

  :deep(.select-row > td.el-table__cell),
  :deep(.zf-file-row--opening > td.el-table__cell) {
    @apply bg-zp/10;
  }

  .dark & {
    :deep(.select-row) {
      --el-text-color-secondary: var(--zf-file-selection-secondary);
    }

    :deep(.select-row > td.el-table__cell) {
      background-color: var(--zf-file-selection-bg);
    }

    :deep(.select-row:is(:hover, .hover-row) > td.el-table__cell) {
      background-color: var(--zf-file-selection-hover-bg);
    }

    :deep(.select-row .zf-file-table__filename) {
      @apply text-primary;
    }

    :deep(.el-table-column--selection .el-checkbox) {
      --el-checkbox-checked-bg-color: var(--zf-file-selection-check-bg);
      --el-checkbox-checked-input-border-color: var(--zf-file-selection-check-bg);
    }

    :deep(
      .el-table-column--selection
        .el-checkbox__input.is-checked:not(.is-disabled)
        .el-checkbox__inner::after
    ) {
      border-color: var(--zf-file-selection-check-ink);
    }

    :deep(
      .el-table-column--selection
        .el-checkbox__input.is-indeterminate:not(.is-disabled)
        .el-checkbox__inner::before
    ) {
      background-color: var(--zf-file-selection-check-ink);
    }
  }

  :deep(.el-table__body tr) {
    transition: opacity 0.2s ease;
  }

  &.zf-file-view--refreshing :deep(.el-table__body-wrapper) {
    @apply pointer-events-none;
  }

  &.zf-file-view--refreshing :deep(.el-table__body tr:not(.zf-file-row--opening)) {
    opacity: 0.42;
  }

  :deep(.zf-file-table__skeleton-icon) {
    @apply mr-3 inline-block size-5 rounded-zf-sm align-middle;
  }

  :deep(.zf-file-table__skeleton-name) {
    @apply inline-block align-middle;
  }

  :deep(.zf-file-table__skeleton-time) {
    width: min(128px, 80%);
  }

  :deep(.zf-file-table__skeleton-size) {
    @apply ml-auto block;
  }

  :deep(.el-table__empty-text) {
    @apply w-full;
  }

  :deep(.group-header-row) {
    background-color: transparent;
    &:hover {
      background-color: transparent;
    }
  }

  :deep(.el-scrollbar__bar.is-horizontal) {
    @apply hidden;
  }
}

#ListTable.zf-file-table--only-back {
  :deep(.el-table__body-wrapper) {
    @apply flex flex-1 flex-col;
  }
  :deep(.el-table__append-wrapper) {
    @apply flex flex-1 flex-col;
  }
}

.el-table {
  @apply select-none;

  :deep(.el-table__body-wrapper) {
    font-weight: 450;
    box-sizing: border-box;
  }

  .el-table__header-wrapper svg {
    @apply -mt-0.5 mr-2 inline w-3;
  }

  .el-table__body-wrapper .zf-file-table__type-icon {
    @apply relative mr-1.5 inline-block align-middle text-xl;
  }
}

.el-table.el-table--default {
  .el-table__header-wrapper svg {
    @apply w-4;
  }

  .el-table__body-wrapper .zf-file-table__type-icon {
    @apply text-2xl;
  }
}

.el-table.el-table--large {
  .el-table__header-wrapper svg {
    @apply w-5;
  }

  .el-table__body-wrapper .zf-file-table__type-icon {
    @apply text-3xl;
  }
}

.zf-file-table__audio-spacer {
  pointer-events: none;
}

.zf-file-table__name-cell-star {
  opacity: 0;
  transition: opacity 0.2s ease;
}

.zf-file-table__name-cell-star.is-favorited {
  opacity: 1;
}

.zf-file-table__name-cell-star--inline {
  opacity: 1;
}

:deep(.el-table__row:hover) .zf-file-table__name-cell-star {
  opacity: 1;
}

@media (pointer: coarse) {
  .zf-file-table__name-cell-star {
    opacity: 1;
  }
}

:deep(.el-table__row.zf-file-locate--flash > td) {
  @apply zf-flash-bg;
}

:deep(.el-table__row.zf-file-locate--flash > td:first-child) {
  box-shadow: inset 3px 0 0 0 var(--el-color-primary);
}

#ListTable.el-table--small :deep(.el-table__body .el-table__cell) {
  height: 40px;
}

#ListTable.el-table--large :deep(.el-table__body .el-table__cell) {
  height: 54px;
}

.zf-file-table__filename--label {
  @apply block truncate;
}
.zf-file-table__search-path {
  @apply mt-0.5 flex max-w-full items-center gap-1 rounded-sm border-0 bg-transparent p-0 text-left text-xs text-secondary hover:text-zp hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}

@media (max-width: 767px) {
  #ListTable.el-table :deep(.el-table__body .el-table__cell) {
    height: 64px;
  }

  .zf-file-table__filename--label {
    @apply line-clamp-2 whitespace-normal break-words;
    overflow-wrap: anywhere;
  }
}
</style>
