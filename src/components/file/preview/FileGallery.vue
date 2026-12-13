<template>
  <div
    class="zf-gallery__body relative"
    :class="[
      `zf-gallery__body--${gallerySettings.layout}`,
      {
        'zf-gallery__body--rounded': gallerySettings.roundedBorder,
        'zf-gallery__body--center': pageLayout === 'center',
        'zf-gallery__body--empty': galleryDisplayList.length === 0,
        'zf-gallery__body--skeleton': skeletonLoading,
      },
    ]"
    :style="galleryStyles"
    @selectstart.prevent
    @dragstart.prevent
  >
    <div
      v-if="skeletonLoading"
      class="zf-gallery__skeleton"
      aria-busy="true"
      aria-label="画廊加载中"
      data-gallery-skeleton
    >
      <el-skeleton animated class="zf-gallery__skeleton-columns">
        <template #template>
          <div
            v-for="(column, columnIndex) in gallerySkeletonColumns"
            :key="columnIndex"
            class="zf-gallery__skeleton-column"
          >
            <div
              v-for="(ratio, itemIndex) in column"
              :key="itemIndex"
              class="zf-gallery-grid__col zf-gallery__skeleton-item"
            >
              <el-skeleton-item
                variant="rect"
                class="zf-gallery__skeleton-media"
                :style="{ aspectRatio: ratio }"
              />
            </div>
          </div>
        </template>
      </el-skeleton>
    </div>

    <div class="zf-gallery__workspace">
      <div
        v-loading="basicLoading || refreshPill"
        class="zf-gallery__main"
        :class="{ 'zf-file-view--refreshing': refreshDim }"
      >
        <Teleport to="body">
          <div v-if="isDragging" class="zf-gallery__selection-box" :style="selectionBoxStyle"></div>
        </Teleport>

        <div
          v-if="galleryDisplayList.length > 0"
          ref="galleryBodyRef"
          class="zf-gallery-grid__body"
          @click="handleBlankClick"
        >
          <div ref="galleryContentRef" :class="{ 'p-4': showGalleryShelf }">
            <FileGalleryShelf
              v-if="showGalleryShelf"
              :items="galleryNonImageFiles"
              :back-item="backItem"
              :class="{ 'mb-4': galleryNonImageFiles.length === 0 }"
              :is-selected="isGallerySelected"
              :is-locate-row="isLocateRow"
              :is-opening="shareMode ? undefined : isNavigationTarget"
              :size-text="getGalleryItemSizeText"
              @open="onGalleryItemClick"
              @select="toggleGallerySelection"
              @contextmenu="showGalleryFileMenu"
              @item-ref="onShelfItemRef"
            >
              <template #favorite="{ item }">
                <FavoriteStar
                  v-if="
                    !shareMode && storageConfigStore.favoriteEnabled && favorite.canFavorite(item)
                  "
                  :favorited="favorite.isRowFavorited(item)"
                  @toggle="favorite.toggleFavorite(item)"
                />
              </template>
            </FileGalleryShelf>
            <h2
              v-if="showNonImageFile && galleryImages.length > 0 && galleryNonImageFiles.length > 0"
              class="flex items-center gap-2 py-4 text-xs text-secondary"
            >
              <span class="font-medium text-regular">图片</span>
              <span>{{ galleryImages.length }} 张</span>
            </h2>
            <template v-if="groupingEnabled && groupedGalleryData.length > 0">
              <div v-for="gGroup in groupedGalleryData" :key="gGroup.key" class="w-full">
                <FileGroupHeader
                  :title="gGroup.label"
                  :count="gGroup.count"
                  :is-expanded="!gGroup.collapsed"
                  @toggle="toggleGroup(gGroup.key)"
                />
                <div v-show="!gGroup.collapsed" class="zf-gallery-grid__columns">
                  <div
                    v-for="(rowItem, rIdx) in gGroup.rows"
                    :key="rIdx"
                    class="zf-gallery-grid__row"
                  >
                    <div
                      v-for="colItem in rowItem"
                      :key="`${galleryItemKeyPrefix}:${colItem.name}`"
                      :ref="(el) => bindGalleryItemRef(el, colItem)"
                      class="zf-gallery-grid__col"
                      :style="getGalleryItemStyle(colItem)"
                      :title="colItem.name"
                      :data-file-type="colItem.type"
                      :data-file-name="colItem.name"
                      :data-path="colItem.path"
                      :data-file-locate-target="isLocateRow(colItem) ? '' : undefined"
                      @contextmenu.prevent="showGalleryFileMenu(colItem, $event)"
                    >
                      <template v-if="colItem?.name">
                        <button
                          type="button"
                          class="zf-gallery__open"
                          :aria-label="`打开 ${colItem.name}`"
                          @click="onGalleryItemClick(colItem, $event)"
                        />
                        <button
                          type="button"
                          class="zf-gallery__selection-toggle"
                          :class="{ 'is-selected': isGallerySelected(colItem) }"
                          :aria-label="isGallerySelected(colItem) ? '取消选择' : '选择'"
                          :title="isGallerySelected(colItem) ? '取消选择' : '选择'"
                          @mousedown.stop
                          @dblclick.stop
                          @click.stop="toggleGallerySelection(colItem, $event)"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="3"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          >
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </button>
                        <FavoriteStar
                          v-if="
                            !shareMode &&
                            storageConfigStore.favoriteEnabled &&
                            favorite.canFavorite(colItem)
                          "
                          :favorited="favorite.isRowFavorited(colItem)"
                          class="zf-gallery__fav-star"
                          @toggle="favorite.toggleFavorite(colItem)"
                        />
                        <div
                          v-show="isGallerySelected(colItem)"
                          :class="[
                            'zf-gallery__overlay',
                            globalConfigStore.zfileConfig.gallery.roundedBorder
                              ? 'rounded-zf-md'
                              : '',
                          ]"
                        ></div>
                        <template
                          v-if="
                            isGalleryImage(colItem) && colItem?.url && !failedSet.has(colItem.name)
                          "
                        >
                          <div
                            class="zf-gallery__media"
                            :class="{
                              'zf-gallery__media--loading': !loadedSet.has(colItem.name),
                            }"
                            :aria-busy="!loadedSet.has(colItem.name)"
                          >
                            <img
                              v-lazy-image="{
                                key: colItem.name,
                                url: getGalleryImageSrc(colItem),
                                group: gGroup.key,
                                column: rIdx,
                              }"
                              class="zf-gallery__img"
                              :style="getGalleryImageStyle(colItem)"
                              draggable="false"
                              :class="[
                                globalConfigStore.zfileConfig.gallery.roundedBorder
                                  ? 'zf-gallery__img--rounded'
                                  : '',
                                hasSpacingOrRounded ? 'zf-gallery__img--bordered' : '',
                              ]"
                              :alt="colItem.name"
                              @load="loadImg"
                              @error="errorImg($event, colItem)"
                            />
                            <div
                              v-if="!loadedSet.has(colItem.name)"
                              class="zf-gallery__placeholder"
                              :class="{ 'zf-shimmer': requestedImageSources.has(colItem.name) }"
                              aria-hidden="true"
                            >
                              <i-heroicons-photo class="h-6 w-6 opacity-50" /><span>正在加载</span>
                            </div>
                          </div>
                          <div
                            v-if="
                              globalConfigStore.zfileConfig.gallery.showInfo &&
                              globalConfigStore.zfileConfig.gallery.showInfoMode === 'hover'
                            "
                            v-show="loadedSet.has(colItem.name)"
                            :class="
                              globalConfigStore.zfileConfig.gallery.roundedBorder
                                ? 'zf-gallery__img--rounded'
                                : ''
                            "
                            class="zf-gallery__img-hover-info"
                          >
                            <span class="zf-gallery__img-name">{{ colItem.name }}</span>
                            <span v-if="gallerySettings.showSize" class="zf-gallery__img-size">{{
                              fileSizeFormat(colItem.size ?? 0)
                            }}</span>
                          </div>
                          <div
                            v-if="
                              globalConfigStore.zfileConfig.gallery.showInfo &&
                              globalConfigStore.zfileConfig.gallery.showInfoMode === 'bottom'
                            "
                          >
                            <div class="zf-gallery__caption">
                              <span class="zf-gallery__img-text">{{ colItem.name }}</span
                              ><span
                                v-if="gallerySettings.showSize"
                                class="zf-gallery__img-caption-size"
                                >{{ getGalleryItemSizeText(colItem) }}</span
                              >
                            </div>
                          </div>
                        </template>
                        <div
                          v-else
                          :class="[
                            'zf-gallery__card',
                            globalConfigStore.zfileConfig.gallery.roundedBorder
                              ? 'zf-gallery__card--rounded'
                              : '',
                            failedSet.has(colItem.name) ? 'zf-gallery__card--error' : '',
                          ]"
                        >
                          <div class="zf-gallery__icon-wrapper">
                            <div class="zf-gallery__icon">
                              <FileTypeIcon
                                :name="
                                  failedSet.has(colItem.name)
                                    ? 'file-type-image'
                                    : 'file-type-' + (colItem.icon || 'file')
                                "
                              />
                            </div>
                          </div>
                          <div class="zf-gallery__info">
                            <span class="zf-gallery__name">{{ colItem.name }}</span>
                            <span class="zf-gallery__size">
                              {{
                                failedSet.has(colItem.name)
                                  ? '图片加载失败'
                                  : getGalleryItemSizeText(colItem)
                              }}
                            </span>
                            <button
                              v-if="failedSet.has(colItem.name)"
                              type="button"
                              class="relative z-20 self-start rounded-zf-sm text-xs text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                              @mousedown.stop
                              @dblclick.stop
                              @click.stop="retryImage(colItem)"
                            >
                              重试
                            </button>
                          </div>
                        </div>
                      </template>
                    </div>
                  </div>
                </div>
              </div>
            </template>
            <template v-else>
              <div class="zf-gallery-grid__columns">
                <div
                  v-for="(rowItem, index) in transferResult"
                  :key="index"
                  class="zf-gallery-grid__row"
                >
                  <div
                    v-for="colItem in rowItem"
                    :key="`${galleryItemKeyPrefix}:${colItem.name}`"
                    :ref="(el) => bindGalleryItemRef(el, colItem)"
                    class="zf-gallery-grid__col"
                    :style="getGalleryItemStyle(colItem)"
                    :title="colItem.name"
                    :data-file-type="colItem.type"
                    :data-file-name="colItem.name"
                    :data-path="colItem.path"
                    :data-file-locate-target="isLocateRow(colItem) ? '' : undefined"
                    @contextmenu.prevent="showGalleryFileMenu(colItem, $event)"
                  >
                    <template v-if="colItem?.name">
                      <button
                        type="button"
                        class="zf-gallery__open"
                        :aria-label="`打开 ${colItem.name}`"
                        @click="onGalleryItemClick(colItem, $event)"
                      />
                      <button
                        v-if="colItem.type !== 'BACK'"
                        type="button"
                        class="zf-gallery__selection-toggle"
                        :class="{ 'is-selected': isGallerySelected(colItem) }"
                        :aria-label="isGallerySelected(colItem) ? '取消选择' : '选择'"
                        :title="isGallerySelected(colItem) ? '取消选择' : '选择'"
                        @mousedown.stop
                        @dblclick.stop
                        @click.stop="toggleGallerySelection(colItem, $event)"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="3"
                          stroke-linecap="round"
                          stroke-linejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </button>
                      <FavoriteStar
                        v-if="
                          !shareMode &&
                          storageConfigStore.favoriteEnabled &&
                          favorite.canFavorite(colItem)
                        "
                        :favorited="favorite.isRowFavorited(colItem)"
                        class="zf-gallery__fav-star"
                        @toggle="favorite.toggleFavorite(colItem)"
                      />
                      <div
                        v-show="isGallerySelected(colItem)"
                        :class="[
                          'zf-gallery__overlay',
                          globalConfigStore.zfileConfig.gallery.roundedBorder
                            ? 'rounded-zf-md'
                            : '',
                        ]"
                      ></div>
                      <template
                        v-if="
                          isGalleryImage(colItem) && colItem?.url && !failedSet.has(colItem.name)
                        "
                      >
                        <div
                          class="zf-gallery__media"
                          :class="{
                            'zf-gallery__media--loading': !loadedSet.has(colItem.name),
                          }"
                          :aria-busy="!loadedSet.has(colItem.name)"
                        >
                          <img
                            v-lazy-image="{
                              key: colItem.name,
                              url: getGalleryImageSrc(colItem),
                              column: index,
                            }"
                            class="zf-gallery__img"
                            :style="getGalleryImageStyle(colItem)"
                            draggable="false"
                            :class="[
                              globalConfigStore.zfileConfig.gallery.roundedBorder
                                ? 'zf-gallery__img--rounded'
                                : '',
                              hasSpacingOrRounded ? 'zf-gallery__img--bordered' : '',
                            ]"
                            :alt="colItem.name"
                            @load="loadImg"
                            @error="errorImg($event, colItem)"
                          />
                          <div
                            v-if="!loadedSet.has(colItem.name)"
                            class="zf-gallery__placeholder"
                            :class="{ 'zf-shimmer': requestedImageSources.has(colItem.name) }"
                            aria-hidden="true"
                          >
                            <i-heroicons-photo class="h-6 w-6 opacity-50" /><span>正在加载</span>
                          </div>
                        </div>
                        <div
                          v-if="
                            globalConfigStore.zfileConfig.gallery.showInfo &&
                            globalConfigStore.zfileConfig.gallery.showInfoMode === 'hover'
                          "
                          v-show="loadedSet.has(colItem.name)"
                          :class="
                            globalConfigStore.zfileConfig.gallery.roundedBorder
                              ? 'zf-gallery__img--rounded'
                              : ''
                          "
                          class="zf-gallery__img-hover-info"
                        >
                          <span class="zf-gallery__img-name">{{ colItem.name }}</span>
                          <span v-if="gallerySettings.showSize" class="zf-gallery__img-size">{{
                            fileSizeFormat(colItem.size ?? 0)
                          }}</span>
                        </div>
                        <div
                          v-if="
                            globalConfigStore.zfileConfig.gallery.showInfo &&
                            globalConfigStore.zfileConfig.gallery.showInfoMode === 'bottom'
                          "
                        >
                          <div class="zf-gallery__caption">
                            <span class="zf-gallery__img-text">{{ colItem.name }}</span
                            ><span
                              v-if="gallerySettings.showSize"
                              class="zf-gallery__img-caption-size"
                              >{{ getGalleryItemSizeText(colItem) }}</span
                            >
                          </div>
                        </div>
                      </template>
                      <div
                        v-else
                        :class="[
                          'zf-gallery__card',
                          globalConfigStore.zfileConfig.gallery.roundedBorder
                            ? 'zf-gallery__card--rounded'
                            : '',
                          failedSet.has(colItem.name) ? 'zf-gallery__card--error' : '',
                        ]"
                      >
                        <div class="zf-gallery__icon-wrapper">
                          <div class="zf-gallery__icon">
                            <FileTypeIcon
                              :name="
                                failedSet.has(colItem.name)
                                  ? 'file-type-image'
                                  : 'file-type-' + (colItem.icon || 'file')
                              "
                            />
                          </div>
                        </div>
                        <div class="zf-gallery__info">
                          <span class="zf-gallery__name">{{ colItem.name }}</span>
                          <span class="zf-gallery__size">
                            {{
                              failedSet.has(colItem.name)
                                ? '图片加载失败'
                                : getGalleryItemSizeText(colItem)
                            }}
                          </span>
                          <button
                            v-if="failedSet.has(colItem.name)"
                            type="button"
                            class="relative z-20 self-start rounded-zf-sm text-xs text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
                            @mousedown.stop
                            @dblclick.stop
                            @click.stop="retryImage(colItem)"
                          >
                            重试
                          </button>
                        </div>
                      </div>
                    </template>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
        <div v-else-if="!initialLoading" class="flex min-h-0 flex-1 items-center justify-center">
          <FileEmptyState
            class="w-full"
            v-bind="galleryEmptyProps"
            @upload="openUploadDialog"
            @action="onGalleryEmptyAction"
            @chip="onEmptyChip"
          />
        </div>
        <div class="zf-gallery__load-more" data-file-list-end="bottom">
          <LoadMoreFile :viewport="galleryBodyRef" />
        </div>
      </div>
      <aside
        v-if="!isMobile && gallerySettings.settingsOpen"
        class="zf-gallery__settings"
        aria-label="画廊设置"
      >
        <div class="zf-gallery__settings-heading">
          <h2>画廊设置</h2>
          <button
            type="button"
            class="zf-icon-btn zf-icon-btn--md"
            aria-label="关闭画廊设置"
            @click="gallerySettings.settingsOpen = false"
          >
            <i-heroicons-x-mark class="h-5 w-5" />
          </button>
        </div>
        <FileGallerySettings />
      </aside>
    </div>
    <ZDrawer
      v-if="isMobile"
      v-model="gallerySettings.settingsOpen"
      title="画廊设置"
      variant="sheet"
      :close-on-click-modal="true"
    >
      <FileGallerySettings />
    </ZDrawer>
  </div>
</template>

<script setup lang="ts">
import { fileSizeFormat, getFileSuffix, isMobile } from '~/utils'
import {
  computed,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
  type ComponentPublicInstance,
} from 'vue'
import { useElementSize } from '@vueuse/core'

import useLazyImageLoading from '~/composables/file/useLazyImageLoading'
import useGlobalConfigStore from '~/stores/global-config'
const globalConfigStore = useGlobalConfigStore()

import useFileDataStore, { type FileListItem } from '~/stores/file-data'
const fileDataStore = useFileDataStore()

import FileGroupHeader from '~/components/file/FileGroupHeader.vue'
import FileGallerySettings from '~/components/file/preview/FileGallerySettings.vue'
import FileGalleryShelf from '~/components/file/preview/FileGalleryShelf.vue'
import ZDrawer from '~/components/common/dialog/ZDrawer.vue'
import { galleryGridRatios } from '~/utils/gallery-settings'
import { layoutGalleryRows } from '~/utils/gallery-layout'
import FavoriteStar from '~/components/file/view/FavoriteStar.vue'
import useFileGrouping from '~/composables/file/useFileGrouping'
import useFavorite from '~/composables/file/useFavorite'
import useFileLocate, { setLocateReveal } from '~/composables/file/useFileLocate'
import useSetting from '~/composables/header/useSetting'
import useRouterData from '~/composables/useRouterData'
import useFileEmptyState from '~/composables/file/useFileEmptyState'
import useFileUpload from '~/composables/file/upload/useFileUpload'
import type { FileEmptyAction } from '~/components/file/view/FileEmptyState.vue'
import useStorageConfigStore from '~/stores/storage-config'
import useGalleryViewMode from '~/composables/file/useGalleryViewMode'
import useFileLoading from '~/composables/file/useFileLoading'
import { normalizeRouteValue } from '~/utils/route-value'
import { devLog } from '~/utils/debug-log'

const { zfileSettingCache } = useSetting()
const gallerySettings = computed(() => zfileSettingCache.value.gallery)
const galleryCaptionHeight = computed(() => {
  const { showInfo, showInfoMode, showSize } = gallerySettings.value
  if (!showInfo || showInfoMode !== 'bottom') return 0
  return showSize ? 54 : 34
})
const galleryStyles = computed(() => ({
  '--gallery-columns': gallerySettings.value.column,
  '--gallery-column-gap': `${gallerySettings.value.columnSpacing}px`,
  '--gallery-row-gap': `${gallerySettings.value.rowSpacing}px`,
  '--gallery-frame-width': `${gallerySettings.value.frameWidth}px`,
  '--gallery-content-padding': `${gallerySettings.value.contentPadding}px`,
  '--gallery-card-inset': `${gallerySettings.value.frameWidth + 1}px`,
  '--gallery-grid-ratio': galleryGridRatios[gallerySettings.value.gridRatio],
  '--gallery-row-height': `${gallerySettings.value.targetRowHeight}px`,
  '--gallery-caption-height': `${galleryCaptionHeight.value}px`,
}))
const props = withDefaults(defineProps<{ shareMode?: boolean }>(), { shareMode: false })
const {
  storageKey: routeStorageKey,
  currentPath: routeCurrentPath,
  routeRef: galleryRouteRef,
} = useRouterData()
const storageKey = computed(() =>
  props.shareMode
    ? `share:${normalizeRouteValue(galleryRouteRef.value?.params?.shareKey, '')}`
    : routeStorageKey.value
)
const currentPath = computed(() =>
  props.shareMode
    ? normalizeRouteValue(galleryRouteRef.value?.query?.path, '/') || '/'
    : routeCurrentPath.value
)
const galleryItemKeyPrefix = computed(() =>
  props.shareMode ? `${storageKey.value}:${currentPath.value}` : committedLocationKey.value
)
const storageConfigStore = useStorageConfigStore()
const pageLayout = computed(() =>
  isMobile.value
    ? storageConfigStore.globalConfig.mobileLayout
    : storageConfigStore.globalConfig.layout
)
const { setGalleryModeManually } = useGalleryViewMode()
const {
  basicLoading,
  skeletonLoading,
  initialLoading,
  refreshDim,
  refreshPill,
  isNavigationTarget,
  committedLocationKey,
} = useFileLoading()
const favorite = useFavorite()
const { isLocateRow } = useFileLocate()

import useFileData from '~/composables/file/useFileData'
import useShareTableOperator from '~/composables/file/useShareTableOperator'
const { openRow: openNormalRow } = useFileData()
const shareOperator = props.shareMode ? useShareTableOperator({ viewType: 'gallery' }) : null
const openRow = (item: FileListItem) =>
  shareOperator ? shareOperator.openRow(item) : openNormalRow(item)

import useFileContextMenu from '~/composables/file/useFileContextMenu'
const { showFileMenu } = useFileContextMenu()

import useFileSelect, { asFileItem, isSameFileItem } from '~/composables/file/useFileSelect'
const { clearSelection, isSelected, selectRows, selectRowsChange } = useFileSelect()
import useFileViewSelection from '~/composables/file/useFileViewSelection'
import useDragSelect from '~/composables/file/useDragSelect'

const showNonImageFile = computed(() => {
  return !!globalConfigStore.zfileConfig.gallery.showNonImageFile
})

const isGalleryImage = (item: FileListItem | null | undefined) => {
  if (item?.type !== 'FILE') {
    return false
  }
  const suffix = getFileSuffix(item?.name || '')
  return constant.fileTypeMap.image.includes(suffix)
}

const galleryFileList = computed(() => {
  const allFiles = fileDataStore.fileList.filter((item) => item.type !== 'BACK')
  if (showNonImageFile.value) {
    return allFiles
  }
  return allFiles.filter((item) => isGalleryImage(item))
})

const galleryImages = computed(() => galleryFileList.value.filter(isGalleryImage))
const galleryNonImageFiles = computed(() =>
  galleryFileList.value.filter((item) => !isGalleryImage(item))
)

const backItem = computed(() => fileDataStore.fileList.find((item) => item.type === 'BACK') || null)
const showBackItem = computed(() => showNonImageFile.value && !!backItem.value)
const showGalleryShelf = computed(
  () => showNonImageFile.value && (galleryNonImageFiles.value.length > 0 || showBackItem.value)
)

const galleryDisplayList = computed(() => {
  if (showBackItem.value) {
    return [backItem.value, ...galleryFileList.value]
  }
  return galleryFileList.value
})

const {
  emptyProps: folderEmptyProps,
  folderName,
  searchActive,
  onEmptyAction,
  onEmptyChip,
} = useFileEmptyState({
  shareMode: props.shareMode,
})
const { openUploadDialog } = useFileUpload()

const otherItemCount = computed(
  () =>
    fileDataStore.fileListSource.filter((item) => item.type !== 'BACK' && !isGalleryImage(item))
      .length
)

const galleryEmptyProps = computed(() => {
  const base = folderEmptyProps.value
  const showAllAction: FileEmptyAction = {
    key: 'show-all',
    label: '显示全部文件',
    icon: 'files',
    primary: true,
  }
  if (searchActive.value) {
    if (showNonImageFile.value || otherItemCount.value === 0) return base
    return {
      title: `找到 ${otherItemCount.value} 项，都不是图片`,
      description: '当前只显示图片。',
      illustration: 'gallery-other' as const,
      actions: [showAllAction, ...('actions' in base ? (base.actions ?? []) : [])],
    }
  }
  const exitAction: FileEmptyAction = { key: 'exit', label: '退出画廊', icon: 'back', ghost: true }
  if (!showNonImageFile.value && otherItemCount.value > 0) {
    return {
      title: folderName.value
        ? `“${folderName.value}” 里没有图片`
        : props.shareMode
          ? '这个分享里没有图片'
          : '这个文件夹里没有图片',
      description: `里面有 ${otherItemCount.value} 个其他项目，当前只显示图片。`,
      illustration: 'gallery-other' as const,
      actions: [showAllAction, exitAction],
    }
  }
  return {
    title: base.title,
    illustration: 'gallery-empty' as const,
    canUpload: 'canUpload' in base ? base.canUpload : false,
    uploadLabel: '上传图片',
    dropNoun: '图片',
    actions: [exitAction],
  }
})

const onGalleryEmptyAction = (key: string) => {
  if (key === 'show-all') {
    zfileSettingCache.value.gallery.showNonImageFile = true
    return
  }
  if (key === 'clear-search') {
    onEmptyAction(key)
    return
  }
  setGalleryModeManually(false)
}

const logGallerySelect = (action: string, payload: Record<string, unknown> = {}) => {
  if (import.meta.env.DEV) {
    console.log('[gallery-select]', action, payload)
  }
}

const showGalleryFileMenu = (item: FileListItem, event: MouseEvent) => {
  logGallerySelect('showContextMenu', {
    name: item?.name,
    selectedTotal: selectRows.value.length,
  })
  showFileMenu(item, null, event)
}

const groupingSetting = computed(() => zfileSettingCache.value?.grouping)
const groupingEnabled = computed(() => !!groupingSetting.value?.enabled)

const { grouped, toggleGroup, revealItem } = useFileGrouping({
  sourceList: galleryImages,
  viewType: 'gallery',
  setting: groupingSetting,
  storageKey,
  currentPath,
})

const visibleGallerySelectableItems = computed(() => {
  const images = groupingEnabled.value ? grouped.value.visibleItems : galleryImages.value
  return [...galleryNonImageFiles.value, ...images]
})

const visibleGallerySelectableFileItems = computed(() =>
  visibleGallerySelectableItems.value.map(asFileItem)
)

const isGallerySelected = (item: FileListItem) => isSelected(asFileItem(item))

const bindGalleryItemRef = (el: Element | ComponentPublicInstance | null, item: FileListItem) => {
  setItemRef(el instanceof Element ? el : null, asFileItem(item))
}

const onShelfItemRef = (el: Element | null, item: FileListItem) => {
  setItemRef(el, asFileItem(item))
}

const galleryColumn = computed(() => globalConfigStore.zfileConfig.gallery.column)

const galleryBodyRef = ref<HTMLElement | null>(null)
const galleryContentRef = ref<HTMLElement | null>(null)
const { width: galleryBodyWidth } = useElementSize(galleryContentRef)

const GALLERY_MAX_HEIGHT_RATIO = 2

const GALLERY_PLACEHOLDER_HEIGHT = 150
const galleryCardPadding = computed(() => (gallerySettings.value.frameWidth + 1) * 2)

const loadedSet = reactive(new Set<string>())

const failedSet = reactive(new Set<string>())

const thumbnailFallbackSet = reactive(new Set<string>())

const getGalleryImageSrc = (item: FileListItem) =>
  (item.thumbnailUrl && !thumbnailFallbackSet.has(item.name) ? item.thumbnailUrl : item.url) ?? ''

const imageRatioMap = reactive(new Map<string, number>())

// 已定列的条目：文件名 -> 列下标。非响应式，避免在 layoutFiles 内写入触发计算属性自身重算
const pinnedColumnMap = new Map<string, number>()

const {
  vLazyImage,
  requestedSources: requestedImageSources,
  reset: resetImageLoading,
} = useLazyImageLoading({
  root: galleryBodyRef,
  margin: { x: 0, y: 120 },
  layout: computed(() => gallerySettings.value.layout),
  onRequest: ({ key, column }) => {
    if (gallerySettings.value.layout === 'masonry' && column !== undefined) {
      pinnedColumnMap.set(key, column)
    }
  },
})

const galleryColWidth = computed(() => {
  const cols = galleryColumn.value
  const columnSpacing = globalConfigStore.zfileConfig.gallery.columnSpacing
  if (!galleryBodyWidth.value || cols <= 0) {
    return 0
  }
  return (galleryBodyWidth.value - (cols - 1) * columnSpacing) / cols
})

const cropLongImage = computed(() => globalConfigStore.zfileConfig.gallery.cropLongImage !== false)

const galleryImgMaxHeight = computed(() => {
  const colWidth = galleryColWidth.value - galleryCardPadding.value
  return gallerySettings.value.layout === 'masonry' && cropLongImage.value && colWidth > 0
    ? `${Math.round(colWidth * GALLERY_MAX_HEIGHT_RATIO)}px`
    : 'none'
})

const estimateItemHeight = (item: FileListItem) => {
  const rowSpacing = globalConfigStore.zfileConfig.gallery.rowSpacing
  const colWidth = galleryColWidth.value - galleryCardPadding.value
  if (!isGalleryImage(item) || !item.url || failedSet.has(item.name))
    return 96 + galleryCardPadding.value + rowSpacing
  const ratio = imageRatioMap.get(item?.name)
  const captionHeight = galleryCaptionHeight.value
  if (colWidth <= 0 || !ratio) {
    return GALLERY_PLACEHOLDER_HEIGHT + captionHeight + galleryCardPadding.value + rowSpacing
  }
  const height = colWidth / ratio
  const maxHeight = colWidth * GALLERY_MAX_HEIGHT_RATIO
  return (
    (cropLongImage.value ? Math.min(height, maxHeight) : height) +
    captionHeight +
    galleryCardPadding.value +
    rowSpacing
  )
}

function layoutFiles(files: FileListItem[]): FileListItem[][] {
  if (!files || files.length === 0) return []
  if (gallerySettings.value.layout !== 'masonry') return [files]
  const cols = Math.max(1, galleryColumn.value)
  const columns: FileListItem[][] = Array.from({ length: cols }, () => [])
  const heights = new Array(cols).fill(0)

  files.forEach((item) => {
    const name = item?.name
    const pinned = pinnedColumnMap.get(name)
    // 条目自身高度是放置之后才累加的，所以它的宽高比揭晓不会改变它自己的落列，只影响后续条目
    const index =
      pinned !== undefined && pinned < cols ? pinned : heights.indexOf(Math.min(...heights))
    columns[index].push(item)
    heights[index] += estimateItemHeight(item)
    if (loadedSet.has(name) || requestedImageSources.has(name)) {
      pinnedColumnMap.set(name, index)
    }
  })

  return columns
}

watch([galleryColumn, cropLongImage, () => gallerySettings.value.layout], () => {
  pinnedColumnMap.clear()
})

const GALLERY_SKELETON_MASONRY_RATIOS = ['3 / 2', '2 / 3', '4 / 3', '3 / 2', '1 / 1', '3 / 4']
const GALLERY_SKELETON_ROWS = 3

const gallerySkeletonColumns = computed(() => {
  const columnCount = Math.max(1, Number(gallerySettings.value.column) || 1)
  const ratioFor = (columnIndex: number, itemIndex: number) => {
    if (gallerySettings.value.layout === 'grid') {
      return galleryGridRatios[gallerySettings.value.gridRatio]
    }
    if (gallerySettings.value.layout === 'rows') {
      return '3 / 2'
    }
    const index = (columnIndex * 2 + itemIndex) % GALLERY_SKELETON_MASONRY_RATIOS.length
    return GALLERY_SKELETON_MASONRY_RATIOS[index]
  }
  return Array.from({ length: columnCount }, (_column, columnIndex) =>
    Array.from({ length: GALLERY_SKELETON_ROWS }, (_item, itemIndex) =>
      ratioFor(columnIndex, itemIndex)
    )
  )
})

// 换目录后同名文件已不是同一张图，宽高比与列号缓存必须失效
watch(props.shareMode ? [storageKey, currentPath] : committedLocationKey, () => {
  resetImageLoading()
  imageRatioMap.clear()
  pinnedColumnMap.clear()
  loadedSet.clear()
  failedSet.clear()
  thumbnailFallbackSet.clear()
})

const transferResult = computed(() => layoutFiles(galleryImages.value))

const groupedGalleryData = computed(() => {
  if (!groupingEnabled.value) return []
  return grouped.value.buckets
    .map((bucket) => {
      const files = bucket.items
      return { ...bucket, count: files.length, items: files, rows: layoutFiles(files) }
    })
    .filter((g) => g.count > 0)
})

const hasSpacingOrRounded = computed(() => {
  const g = gallerySettings.value
  return g.columnSpacing > 0 || g.rowSpacing > 0 || g.roundedBorder
})
const rowSizes = computed(() => {
  const sizes = new Map<string, { width: number; height: number }>()
  if (gallerySettings.value.layout !== 'rows') return sizes
  const lists = groupingEnabled.value
    ? groupedGalleryData.value.map((group) => group.items)
    : [galleryImages.value]
  for (const items of lists) {
    const entries = items.map((item) => ({
      key: item.name,
      ratio:
        isGalleryImage(item) && !failedSet.has(item.name) && imageRatioMap.has(item.name)
          ? (imageRatioMap.get(item.name) ?? 1)
          : 1,
    }))
    for (const [key, value] of layoutGalleryRows(
      entries,
      galleryBodyWidth.value,
      gallerySettings.value.targetRowHeight,
      gallerySettings.value.columnSpacing,
      galleryCardPadding.value
    ))
      sizes.set(key, value)
  }
  return sizes
})
const getGalleryItemStyle = (item: FileListItem) => {
  const size = rowSizes.value.get(item.name)
  return size ? { width: `${size.width}px`, '--gallery-item-height': `${size.height}px` } : {}
}
const getGalleryImageStyle = (item: FileListItem) => {
  const size = rowSizes.value.get(item.name)
  if (gallerySettings.value.layout === 'rows') {
    return {
      height: `${size ? size.height : gallerySettings.value.targetRowHeight}px`,
    }
  }
  return {}
}

import useFilePreview from '~/composables/file/useFilePreview'
const { openImage } = useFilePreview()
const openGalleryItem = (item: FileListItem) => {
  if (isGalleryImage(item)) {
    if (loadedSet.has(item.name)) {
      openImage(item)
    }
    return
  }

  devLog('gallery', 'open-file-from-gallery', {
    name: item?.name,
    type: item?.type || 'unknown',
    fileType: item?.fileType || 'unknown',
  })
  openRow(item)
}

const { onBlankClick, onItemClick } = useFileViewSelection({
  viewType: 'gallery',
  selectableItems: visibleGallerySelectableFileItems,
  openItem: (item) => openGalleryItem(item as unknown as FileListItem),
  allowShortcuts: () => fileDataStore.imgMode,
})

let ignoreBlankClickDispatchedByDragEnd = false

const ignoreBlankClickUntilDragEndEventsSettle = () => {
  ignoreBlankClickDispatchedByDragEnd = true
  window.setTimeout(() => {
    ignoreBlankClickDispatchedByDragEnd = false
  }, 0)
}

const { isDragging, selectionBoxStyle, setItemRef } = useDragSelect({
  surfaceRef: galleryBodyRef,
  selectableItems: visibleGallerySelectableFileItems,
  selectedItems: selectRows,
  onSelectionChange: selectRowsChange,
  onDragComplete: (dragged) => {
    if (dragged) {
      ignoreBlankClickUntilDragEndEventsSettle()
    }
  },
  itemSelector: '[data-file-name]',
})

const getGalleryItemSizeText = (item: FileListItem) => {
  if (item?.type === 'BACK') {
    return '上一级'
  }
  if (item?.type !== 'FILE') {
    return '-'
  }
  if (item.size === 0) {
    return '0 B'
  }
  if (item.size === -1) {
    return '未知'
  }
  if (typeof item.size !== 'number') {
    return '-'
  }
  return fileSizeFormat(item.size)
}

const handleBlankClick = (event: MouseEvent) => {
  if (ignoreBlankClickDispatchedByDragEnd) {
    ignoreBlankClickDispatchedByDragEnd = false
    return
  }
  onBlankClick(event, '[data-file-name], [data-gallery-navigation]')
}

const onGalleryItemClick = (item: FileListItem, event: MouseEvent) => {
  if (item?.type === 'BACK') {
    openRow(item)
    return
  }
  onItemClick(asFileItem(item), event, {
    openOnPlainClick: true,
  })
}

const toggleGallerySelection = (item: FileListItem, event?: MouseEvent) => {
  onItemClick(
    asFileItem(item),
    {
      ctrlKey: event?.ctrlKey,
      metaKey: event?.metaKey,
      shiftKey: event?.shiftKey,
    },
    {
      isSelectionTrigger: true,
      openOnPlainClick: false,
    }
  )
}

const loadImg = (e: Event) => {
  const img = e.currentTarget
  if (!(img instanceof HTMLImageElement) || !galleryBodyRef.value?.contains(img)) return
  loadedSet.add(img.alt)
  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
    imageRatioMap.set(img.alt, img.naturalWidth / img.naturalHeight)
  }
}

const retryImage = (item: FileListItem) => {
  requestedImageSources.delete(item.name)
  failedSet.delete(item.name)
  loadedSet.delete(item.name)
}

const errorImg = (e: Event, item: FileListItem) => {
  const target = e?.currentTarget
  const name =
    target instanceof HTMLImageElement && galleryBodyRef.value?.contains(target)
      ? target.alt
      : undefined
  if (!name) return
  if (item.thumbnailUrl && !thumbnailFallbackSet.has(name)) {
    thumbnailFallbackSet.add(name)
    return
  }
  failedSet.add(name)
  loadedSet.delete(name)
}

watch(showNonImageFile, (enabled) => {
  clearSelection()
  devLog('gallery', 'render-mode', {
    showNonImageFile: enabled,
    total: galleryFileList.value.length,
  })
})

onMounted(() => {
  setLocateReveal(revealItem)
  const visibleSelection = selectRows.value.filter((item) =>
    visibleGallerySelectableItems.value.some((visibleItem) => isSameFileItem(visibleItem, item))
  )
  if (visibleSelection.length !== selectRows.value.length) {
    selectRowsChange(visibleSelection)
  }
  logGallerySelect('init', {
    fileTotal: galleryFileList.value.length,
    showNonImageFile: showNonImageFile.value,
  })
  devLog('gallery', 'render-mode', {
    showNonImageFile: showNonImageFile.value,
    total: galleryFileList.value.length,
  })
})

onBeforeUnmount(() => {
  setLocateReveal(null)
})
</script>

<style lang="scss" scoped>
.zf-gallery__selection-box {
  @apply pointer-events-none fixed z-50 border border-zp/80 bg-zp/10;
}
.zf-gallery__body {
  @apply flex h-full min-h-0 select-none flex-col;
  --gallery-card-radius: 0px;
  --gallery-media-radius: 0px;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  &--rounded {
    --gallery-card-radius: var(--zf-radius-lg);
    --gallery-media-radius: var(--zf-radius-md);
  }
  .zf-gallery__workspace {
    @apply flex min-h-0 flex-1;
  }
  .zf-gallery__main {
    @apply flex min-h-0 min-w-0 flex-1 flex-col bg-page;
  }
  &--center .zf-gallery__main,
  &--empty .zf-gallery__main {
    @apply bg-surface;
  }
  .zf-gallery__settings {
    @apply w-80 shrink-0 overflow-y-auto overscroll-contain border-l border-border bg-surface p-5;
  }
  &--center .zf-gallery__settings {
    @apply border-r;
  }
  .zf-gallery__settings-heading {
    @apply mb-6 flex items-center justify-between gap-3 border-b border-border pb-4;
    h2 {
      @apply text-base font-semibold text-primary;
    }
  }
  .zf-gallery-grid__body {
    @apply relative min-h-0 flex-1 overflow-y-auto;
    padding: var(--gallery-content-padding);
  }
  .zf-gallery-grid__columns {
    @apply grid w-full;
    grid-template-columns: repeat(var(--gallery-columns), minmax(0, 1fr));
    gap: var(--gallery-column-gap);
  }
  .zf-gallery-grid__row {
    @apply min-w-0 flex-1;
  }
  .zf-gallery-grid__col {
    @apply relative flex min-w-0 flex-col border border-border-light bg-surface text-left;
    isolation: isolate;
    padding: var(--gallery-frame-width);
    margin-bottom: var(--gallery-row-gap);
    border-radius: var(--gallery-card-radius);
    &:has(.zf-gallery__card) {
      .zf-gallery__selection-toggle {
        bottom: 0.5rem;
      }
    }
    .zf-gallery__open {
      @apply absolute inset-0 z-10 cursor-pointer border-0 bg-transparent p-0 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp;
      border-radius: var(--gallery-card-radius);
    }
    .zf-gallery__overlay {
      @apply pointer-events-none absolute inset-0 z-10;
      border-radius: var(--gallery-card-radius);
      background: rgb(var(--zfile-primary-rgb) / 0.06);
      box-shadow: inset 0 0 0 2px rgb(var(--zfile-primary-rgb) / 0.8);
    }
    .zf-gallery__selection-toggle {
      @apply absolute z-20 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface/95 text-transparent opacity-0 shadow-sm transition-opacity duration-200;
      right: calc(var(--gallery-frame-width) + 0.5rem);
      bottom: calc(var(--gallery-frame-width) + var(--gallery-caption-height) + 0.5rem);
      svg {
        @apply h-4 w-4;
      }
      &:focus-visible {
        @apply opacity-100 outline outline-2 outline-zp;
      }
      &.is-selected {
        @apply border-zp bg-zp text-on-zp opacity-100;
      }
    }
    &:hover .zf-gallery__selection-toggle,
    &:focus-within .zf-gallery__selection-toggle {
      @apply opacity-100;
    }
    .zf-gallery__fav-star {
      @apply absolute z-20 bg-surface/95 opacity-0 shadow-sm;
      left: calc(var(--gallery-frame-width) + 0.5rem);
      top: calc(var(--gallery-frame-width) + 0.5rem);
      &.is-favorited {
        @apply opacity-100;
      }
    }
    &:hover .zf-gallery__fav-star,
    &:focus-within .zf-gallery__fav-star {
      @apply opacity-100;
    }
    &.zf-file-locate--flash {
      @apply zf-flash-ring;
    }
    .zf-gallery__img {
      @apply w-full object-cover;
      border-radius: var(--gallery-media-radius);
      max-height: v-bind('galleryImgMaxHeight');
      -webkit-user-drag: none;
    }
    .zf-gallery__media {
      @apply relative overflow-hidden;
      border-radius: var(--gallery-media-radius);
    }
    .zf-gallery__media--loading .zf-gallery__img {
      opacity: 0;
      min-height: 150px;
    }
    .zf-gallery__placeholder {
      @apply pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 overflow-hidden bg-zf-tile text-xs text-secondary;
    }
    .zf-gallery__media:not(.zf-gallery__media--loading) .zf-gallery__img {
      animation: gallery-fade-in 0.2s ease-out both;
    }
    .zf-gallery__card {
      @apply flex min-h-24 w-full cursor-pointer items-center gap-3 px-3 py-4 text-regular;
    }
    .zf-gallery__icon-wrapper {
      @apply flex shrink-0 items-center justify-center;
    }
    .zf-gallery__icon {
      @apply flex h-10 w-10 items-center justify-center;
      svg {
        @apply h-full w-full object-contain;
      }
    }
    .zf-gallery__info {
      @apply flex min-w-0 flex-col gap-1;
    }
    .zf-gallery__name {
      @apply line-clamp-2 break-all text-sm font-medium leading-snug text-regular;
    }
    .zf-gallery__size {
      @apply text-xs text-secondary;
    }
    .zf-gallery__card--error .zf-gallery__size {
      color: var(--el-color-danger);
    }
    .zf-gallery__caption {
      @apply flex flex-col px-1 pb-1 pt-2.5;
    }
    .zf-gallery__img-text {
      @apply block truncate text-sm font-medium leading-5 text-regular;
    }
    .zf-gallery__img-caption-size {
      @apply mt-0.5 block text-xs text-secondary;
      line-height: 18px;
    }
    .zf-gallery__img-hover-info {
      @apply pointer-events-none absolute flex flex-col gap-0.5 pb-3 pl-3 pr-10 pt-8 text-white opacity-0 transition-opacity duration-200;
      inset: auto var(--gallery-card-inset) var(--gallery-card-inset);
      border-radius: var(--gallery-media-radius);
      background: linear-gradient(
        to top,
        rgba(0, 0, 0, 0.78),
        rgba(0, 0, 0, 0.32) 45%,
        transparent
      );
      .zf-gallery__img-name {
        @apply truncate text-sm font-medium leading-snug;
      }
      .zf-gallery__img-size {
        @apply truncate text-xs text-white/75;
      }
    }
    &:hover .zf-gallery__img-hover-info,
    &:focus-within .zf-gallery__img-hover-info {
      @apply opacity-100;
    }
  }
  &--grid {
    .zf-gallery-grid__columns {
      display: grid;
      grid-template-columns: repeat(var(--gallery-columns), minmax(0, 1fr));
      gap: var(--gallery-row-gap) var(--gallery-column-gap);
    }
    .zf-gallery-grid__row {
      display: contents;
    }
    .zf-gallery-grid__col {
      @apply m-0 self-start;
    }
    .zf-gallery__img {
      aspect-ratio: var(--gallery-grid-ratio);
    }
    .zf-gallery-grid__col .zf-gallery__media--loading .zf-gallery__img {
      min-height: 0;
    }
  }
  &--rows {
    --gallery-item-height: var(--gallery-row-height);

    .zf-gallery-grid__col .zf-gallery__media--loading .zf-gallery__img {
      min-height: 0;
    }
    .zf-gallery-grid__columns {
      @apply flex flex-wrap items-start;
      gap: var(--gallery-row-gap) var(--gallery-column-gap);
    }
    .zf-gallery-grid__row {
      display: contents;
    }
    .zf-gallery-grid__col {
      @apply m-0 shrink-0;
      width: min(100%, calc(var(--gallery-row-height) + 2 * var(--gallery-card-inset)));
      .zf-gallery__card {
        min-height: calc(var(--gallery-item-height) + var(--gallery-caption-height));
      }
    }
  }
  .zf-gallery__load-more {
    @apply px-4 pb-4;
  }
}
@keyframes gallery-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.zf-gallery__body--skeleton {
  min-height: 100vh;
}
.zf-gallery__body .zf-gallery__skeleton {
  @apply absolute inset-0 z-20 overflow-hidden bg-page;
  padding: max(var(--gallery-content-padding), 1rem);
}
.zf-gallery__body--center .zf-gallery__skeleton {
  @apply bg-surface;
}
.zf-gallery__body .zf-gallery__skeleton-columns {
  @apply grid w-full items-start;
  grid-template-columns: repeat(var(--gallery-columns), minmax(0, 1fr));
  gap: var(--gallery-column-gap);
}
.zf-gallery__body .zf-gallery__skeleton-column {
  @apply flex min-w-0 flex-col;
}
.zf-gallery__body .zf-gallery__skeleton-item {
  @apply cursor-default;
}
.zf-gallery__body .zf-gallery__skeleton-media {
  @apply block h-auto w-full;
  border-radius: var(--gallery-media-radius);
}
.zf-gallery__body .zf-gallery__main {
  .zf-gallery-grid__col,
  :deep(.zf-gallery-grid__col),
  h2 {
    transition: opacity 0.2s ease;
  }
  &.zf-file-view--refreshing {
    .zf-gallery-grid__body {
      @apply pointer-events-none;
    }
    .zf-gallery-grid__col:not(.zf-file-row--opening),
    :deep(.zf-gallery-grid__col:not(.zf-file-row--opening)),
    :deep(.zf-gallery-shelf h2),
    h2 {
      opacity: 0.42;
    }
  }
}

@media (pointer: coarse) {
  .zf-gallery__body .zf-gallery-grid__col {
    .zf-gallery__selection-toggle,
    .zf-gallery__fav-star {
      @apply opacity-100;
    }
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-gallery__body .zf-gallery-grid__col {
    &,
    .zf-gallery__media:not(.zf-gallery__media--loading) .zf-gallery__img {
      animation: none;
    }
  }
}
</style>
