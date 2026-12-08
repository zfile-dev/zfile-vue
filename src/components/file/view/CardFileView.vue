<template>
  <!-- 外层 Transition 依赖稳定的单根元素来切换文件视图。 -->
  <div class="zf-file-view__root">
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
        fileDataStore.fileList.length === 0
      "
      v-bind="emptyProps"
      @upload="openUploadDialog"
      @new-folder="newFolder()"
      @new-file="newFile()"
      @action="onEmptyAction"
      @chip="onEmptyChip"
    />
    <div
      v-else-if="!fileDataStore.imgMode"
      ref="fileRef"
      v-loading="basicLoading || refreshPill"
      class="zf-file-card"
      :class="[
        'zf-file-card--size-' + cardSize,
        {
          'zf-file-list--light': enableListAnimation && !enableEntranceStagger,
          'zf-file-list--stagger': enableEntranceStagger,
          'zf-file-view--refreshing': refreshDim,
        },
      ]"
      :style="fileListAnimationStyle"
    >
      <Teleport to="body">
        <div
          v-if="isDragging && !skeletonLoading"
          class="zf-file-view__drag-box"
          :style="selectionBoxStyle"
        ></div>
      </Teleport>

      <template v-if="skeletonLoading">
        <div
          v-for="index in skeletonCardData"
          :key="'card-skeleton-' + index"
          class="zf-file-card__skeleton-item"
          :class="'zf-file-card__skeleton-item--' + cardSize"
        >
          <el-skeleton animated class="zf-file-card__skeleton">
            <template #template>
              <div class="zf-file-card__skeleton-icon-wrapper">
                <el-skeleton-item variant="rect" class="zf-file-card__skeleton-icon" />
              </div>
              <div class="zf-file-card__skeleton-info">
                <el-skeleton-item
                  variant="text"
                  class="zf-file-card__skeleton-text"
                  :style="{ width: `${48 + ((index * 17) % 32)}%` }"
                />
              </div>
            </template>
          </el-skeleton>
        </div>
      </template>

      <template v-else-if="fileDataStore.fileList.length === 0">
        <div v-show="!fileListLoading" class="zf-file-card__empty">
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

      <template v-else>
        <template v-if="groupingEnabled && grouped.buckets.length > 0">
          <FileCardItem
            v-for="(item, backIndex) in backRows"
            :key="`BACK-${item.path || ''}-${item.name || backIndex}`"
            :ref="(el) => bindCardRef(el, item)"
            :item="item"
            :size="cardSize"
            :class="cardRowClassName(item, backIndex)"
            :share-mode="shareMode"
            :selected="isCardSelected(item)"
            :locate-target="isLocateRow(item)"
            :opening="isNavigationTarget(item)"
            :show-favorite="
              !shareMode && storageConfigStore.favoriteEnabled && favorite.canFavorite(item)
            "
            :favorited="favorite.isRowFavorited(item)"
            @contextmenu="showCardFileMenu(item, $event)"
            @click="clickRow(item)"
            @dblclick="dblclickRow(item)"
            @activate="tableClickRow(item)"
            @select="toggleCardSelection(item, $event)"
            @favorite="favorite.toggleFavorite(item)"
          />
          <template v-for="bucket in grouped.buckets" :key="bucket.key">
            <div class="zf-file-card__group-header">
              <FileGroupHeader
                :title="bucket.label"
                :count="bucket.count"
                :is-expanded="!bucket.collapsed"
                @toggle="toggleGroup(bucket.key)"
              />
            </div>
            <template v-if="!bucket.collapsed">
              <FileCardItem
                v-for="(item, index) in bucket.items"
                :key="`${item.type || 'ITEM'}-${item.path || ''}-${item.name || index}`"
                :ref="(el) => bindCardRef(el, item)"
                :item="item"
                :size="cardSize"
                :class="cardRowClassName(item, index)"
                :share-mode="shareMode"
                :selected="isCardSelected(item)"
                :locate-target="isLocateRow(item)"
                :opening="isNavigationTarget(item)"
                :show-favorite="
                  !shareMode && storageConfigStore.favoriteEnabled && favorite.canFavorite(item)
                "
                :favorited="favorite.isRowFavorited(item)"
                @contextmenu="showCardFileMenu(item, $event)"
                @click="clickRow(item)"
                @dblclick="dblclickRow(item)"
                @activate="tableClickRow(item)"
                @select="toggleCardSelection(item, $event)"
                @favorite="favorite.toggleFavorite(item)"
              />
            </template>
          </template>
        </template>

        <template v-else>
          <FileCardItem
            v-for="(item, index) in fileDataStore.fileList"
            :key="`${item.type || 'ITEM'}-${item.path || ''}-${item.name || index}`"
            :ref="(el) => bindCardRef(el, item)"
            :item="item"
            :size="cardSize"
            :class="cardRowClassName(item, index)"
            :share-mode="shareMode"
            :selected="isCardSelected(item)"
            :locate-target="isLocateRow(item)"
            :opening="isNavigationTarget(item)"
            :show-favorite="
              !shareMode && storageConfigStore.favoriteEnabled && favorite.canFavorite(item)
            "
            :favorited="favorite.isRowFavorited(item)"
            @contextmenu="showCardFileMenu(item, $event)"
            @click="clickRow(item)"
            @dblclick="dblclickRow(item)"
            @activate="tableClickRow(item)"
            @select="toggleCardSelection(item, $event)"
            @favorite="favorite.toggleFavorite(item)"
          />
        </template>
      </template>
      <div class="zf-file-card__load-more" data-file-list-end="bottom">
        <LoadMoreFile v-show="skeletonLoading !== true && basicLoading !== true" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { useElementSize } from '@vueuse/core'
import '~/assets/table-animation.scss'

import useFileDataStore, { type FileListItem } from '~/stores/file-data'
const fileDataStore = useFileDataStore()

import useStorageConfigStore from '~/stores/storage-config'
const storageConfigStore = useStorageConfigStore()

const cardSize = computed(
  () => (storageConfigStore.globalConfig?.tableSize || 'default') as 'small' | 'default' | 'large'
)

import FileGroupHeader from '~/components/file/FileGroupHeader.vue'
import FileCardItem from '~/components/file/view/FileCardItem.vue'
import useFileGrouping from '~/composables/file/useFileGrouping'
import useFavorite from '~/composables/file/useFavorite'
import useFileLocate, { setLocateReveal } from '~/composables/file/useFileLocate'
import useSetting from '~/composables/header/useSetting'
import useRouterData from '~/composables/useRouterData'

const favorite = useFavorite()
const { isLocateRow } = useFileLocate()

const { zfileSettingCache } = useSetting()
const { storageKey, currentPath } = useRouterData()

const groupingSetting = computed(() => zfileSettingCache.value?.grouping)
const groupingEnabled = computed(() => !!groupingSetting.value?.enabled)

const { grouped, toggleGroup, revealItem } = useFileGrouping({
  sourceList: computed(() => fileDataStore.fileList),
  viewType: 'card',
  setting: groupingSetting,
  storageKey,
  currentPath,
})

import useFileLoading from '~/composables/file/useFileLoading'
const { basicLoading, skeletonLoading, loading, refreshDim, refreshPill, isNavigationTarget } =
  useFileLoading()

import useFileSelect, { asFileItem } from '~/composables/file/useFileSelect'
const { selectRows, selectRowsChange, tableRowClassName, toggleRowSelection, isSelected } =
  useFileSelect()

const props = defineProps({
  shareMode: { type: Boolean, default: false },
})

import useFileEmptyState from '~/composables/file/useFileEmptyState'
const { noAvailableStorage, fileListLoading, emptyProps, onEmptyAction, onEmptyChip } =
  useFileEmptyState({
    shareMode: props.shareMode,
  })

import useFileViewError from '~/composables/file/useFileViewError'
import FileErrorState from '~/components/file/view/FileErrorState.vue'
const { errorState } = useFileViewError()

import useFileUpload from '~/composables/file/upload/useFileUpload'
import useFileOperator from '~/composables/file/useFileOperator'
const { openUploadDialog } = useFileUpload()
const { newFolder, newFile } = useFileOperator()

import useTableOperator from '~/composables/file/useTableOperator'
import useShareTableOperator from '~/composables/file/useShareTableOperator'
const computedFileList = computed(() => {
  return fileDataStore.fileList.filter((item) => item.type !== 'BACK')
})

const visibleSelectableRows = computed(() => {
  if (!groupingEnabled.value) {
    return computedFileList.value
  }
  return grouped.value.visibleItems.filter((item) => item.type !== 'BACK')
})

const { tableClickRow, tableDbClickRow } = props.shareMode
  ? useShareTableOperator({
      viewType: 'card',
      getSelectableRows: () => visibleSelectableRows.value,
    })
  : useTableOperator({
      viewType: 'card',
      getSelectableRows: () => visibleSelectableRows.value,
    })

import useFileContextMenu from '~/composables/file/useFileContextMenu'
const { showFileMenu } = useFileContextMenu()

import useFileListAnimation from '~/composables/file/useFileListAnimation'

const fileRef = ref<HTMLElement | null>(null)

const { fileListAnimationStyle, enableListAnimation, enableEntranceStagger } = useFileListAnimation(
  {
    fileListLengthRef: computed(() => fileDataStore.fileList.length),
    loadingRef: loading,
    skeletonLoadingRef: skeletonLoading,
  }
)

const SKELETON_CARD_METRICS = {
  small: { minWidth: 100, gap: 12, height: 104 },
  default: { minWidth: 140, gap: 16, height: 138 },
  large: { minWidth: 180, gap: 24, height: 194 },
}
const SKELETON_CARD_TOP_OFFSET = 220
const SKELETON_CARD_MAX = 60

const { width: fileCardWidth } = useElementSize(fileRef)

const skeletonCardData = computed(() => {
  const metrics = SKELETON_CARD_METRICS[cardSize.value] || SKELETON_CARD_METRICS.default
  const containerWidth = fileCardWidth.value || window.innerWidth
  const columns = Math.max(
    1,
    Math.floor((containerWidth + metrics.gap) / (metrics.minWidth + metrics.gap))
  )
  const rows = Math.max(
    1,
    Math.ceil((window.innerHeight - SKELETON_CARD_TOP_OFFSET) / (metrics.height + metrics.gap))
  )
  const skeletonSize = Math.min(columns * rows, SKELETON_CARD_MAX)
  return Array.from({ length: skeletonSize }, (_item, index) => index)
})

const backRows = computed(() => {
  return fileDataStore.fileList.filter((item) => item.type === 'BACK')
})

import useDragSelect from '~/composables/file/useDragSelect'

const dragSurfaceRef = ref<HTMLElement | null>(null)
watch(
  fileRef,
  (el) => {
    dragSurfaceRef.value = el ? el.closest<HTMLElement>('[data-file-surface]') || el : null
  },
  { immediate: true }
)

const visibleSelectableFileItems = computed(() => visibleSelectableRows.value.map(asFileItem))

const { isDragging, selectionBoxStyle, setItemRef } = useDragSelect({
  surfaceRef: dragSurfaceRef,
  selectableItems: visibleSelectableFileItems,
  selectedItems: selectRows,
  onSelectionChange: selectRowsChange,
})

const bindCardRef = (el: Element | ComponentPublicInstance | null, item: FileListItem) => {
  setItemRef((el && '$el' in el && el.$el) || null, asFileItem(item))
}

const isCardSelected = (item: FileListItem) => isSelected(asFileItem(item))

const cardRowClassName = (item: FileListItem, rowIndex: number) =>
  tableRowClassName({ row: asFileItem(item), rowIndex })

const showCardFileMenu = (item: FileListItem, e: MouseEvent) => {
  toggleRowSelection(asFileItem(item), true)
  showFileMenu(item, null, e)
}

const clickRow = (item: FileListItem) => {
  tableClickRow(item, {})
}

const toggleCardSelection = (item: FileListItem, event?: MouseEvent) => {
  tableClickRow(item, {
    type: 'selection',
    ctrlKey: event?.ctrlKey,
    metaKey: event?.metaKey,
    shiftKey: event?.shiftKey,
  })
}

const dblclickRow = (item: FileListItem) => {
  tableDbClickRow(item)
}

onMounted(() => setLocateReveal(revealItem))
onBeforeUnmount(() => setLocateReveal(null))
</script>

<style scoped lang="scss">
@media (pointer: coarse) {
  .zf-file-view__root {
    -webkit-touch-callout: none;
    -webkit-user-select: none;
    user-select: none;
  }
}

.zf-file-card {
  @apply relative grid select-none pt-2;
  align-content: start;
  padding-inline: var(--zf-file-gutter, 0.5rem);
  padding-bottom: calc(
    0.5rem + max(var(--audio-main-offset, 0px), var(--selection-bar-offset, 0px))
  );
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: 1rem;
}

.zf-file-card__empty {
  grid-column: 1 / -1;
  @apply flex flex-1 items-center justify-center;
  min-height: max(200px, 50vh);
}

.zf-file-card__group-header {
  grid-column: 1 / -1;
}

.zf-file-card__load-more {
  grid-column: 1 / -1;
}

.zf-file-view__drag-box {
  @apply pointer-events-none fixed z-50;
  background-color: rgb(var(--zfile-primary-rgb) / 0.15);
  border: 1.5px dashed rgb(var(--zfile-primary-rgb) / 0.6);
  border-radius: var(--zf-radius-sm);
}

.zf-file-card__skeleton-item {
  @apply flex flex-col rounded-zf-xl border border-border-light bg-surface pt-5 shadow-sm;
}

.zf-file-card__skeleton {
  @apply flex flex-1 flex-col;
}

.zf-file-card__skeleton-icon-wrapper {
  @apply flex flex-1 items-center justify-center;
}

.zf-file-card__skeleton-icon {
  @apply h-16 w-16 rounded-zf-xl;
}

.zf-file-card__skeleton-info {
  @apply box-border flex w-full items-start justify-center px-3 pb-3 pt-1;
  height: 3.5em;
}

.zf-file-card__skeleton-item--small {
  @apply pt-3;

  .zf-file-card__skeleton-icon {
    @apply h-10 w-10 rounded-zf-lg;
  }

  .zf-file-card__skeleton-info {
    @apply px-2 pb-2;
    height: 3em;
  }
}

.zf-file-card__skeleton-item--large {
  @apply pt-8;

  .zf-file-card__skeleton-icon {
    @apply h-24 w-24;
  }

  .zf-file-card__skeleton-info {
    @apply px-4 pb-4;
    height: 4em;
  }
}

.zf-file-card.zf-file-view--refreshing {
  @apply pointer-events-none;

  > :deep(.zf-file-card__item:not(.zf-file-row--opening)),
  > .zf-file-card__group-header {
    opacity: 0.42;
  }
}

.zf-file-card :deep(.zf-file-card__item) {
  transition-property: background-color, border-color, box-shadow, opacity;
}

.zf-file-card :deep(.zf-file-card__item.zf-file-row--opening) {
  @apply border-zp/35 bg-zp/10;
}

.zf-file-card--size-small {
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 0.75rem;
}

.zf-file-card--size-default {
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 1rem;
}

.zf-file-card--size-large {
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 1.5rem;
}
</style>
