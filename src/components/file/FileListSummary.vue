<script setup lang="ts">
import SiteFileIcon from '~/components/SiteFileIcon.vue'
import FileGalleryToolbar from '~/components/file/preview/FileGalleryToolbar.vue'
import FileViewSwitcher from '~/components/file/FileViewSwitcher.vue'
import useFileDataStore from '~/stores/file-data'
import useFileSelect from '~/composables/file/useFileSelect'
import useFileLoading from '~/composables/file/useFileLoading'
import useFileViewError from '~/composables/file/useFileViewError'

defineProps<{ aligned?: boolean }>()

const fileDataStore = useFileDataStore()
const { selectFiles, selectFolders, selectStatistics, clearSelection } = useFileSelect()
const { loading, firstLoading, initialLoading, skeletonLoading, refreshDim } = useFileLoading()
const { errorState } = useFileViewError()

const ready = computed(
  () =>
    (!loading.value || firstLoading.value) &&
    !skeletonLoading.value &&
    !errorState.value &&
    fileDataStore.loadFileSize >= 0
)
const placeholderVisible = computed(
  () => !errorState.value && (skeletonLoading.value || initialLoading.value)
)

const counts = computed(() =>
  fileDataStore.fileListSource.reduce(
    (result, item) => {
      if (item.type === 'FILE') result.files += 1
      if (item.type === 'FOLDER') result.folders += 1
      if (item.type === 'ROOT' && item.virtual) result.folders += 1
      if (item.type === 'ROOT' && !item.virtual) result.storages += 1
      return result
    },
    { files: 0, folders: 0, storages: 0 }
  )
)
const displayedCounts = computed(() =>
  selectStatistics.value.isSelected
    ? { files: selectFiles.value.length, folders: selectFolders.value.length }
    : { files: counts.value.files, folders: counts.value.folders + counts.value.storages }
)
const onlyStorages = computed(
  () =>
    !selectStatistics.value.isSelected &&
    counts.value.storages > 0 &&
    !counts.value.files &&
    !counts.value.folders
)
const displayedTotal = computed(() => displayedCounts.value.files + displayedCounts.value.folders)
const statisticsLabel = computed(() => {
  if (!ready.value) return ''
  if (onlyStorages.value) {
    return `${counts.value.storages} 个存储源`
  }
  const prefix = selectStatistics.value.isSelected ? '已选 ' : ''
  return `${prefix}${displayedCounts.value.files} 个文件 · ${displayedCounts.value.folders} 个文件夹`
})
</script>

<template>
  <div
    class="zf-file-summary flex min-w-0 shrink-0 flex-wrap items-center gap-x-2 gap-y-2 text-xs text-secondary lg:gap-x-3"
    :class="{ 'zf-file-summary--aligned': aligned }"
    data-file-list-summary
  >
    <slot name="leading" />
    <div
      class="zf-file-summary__stats order-1 flex min-w-0 flex-1 items-center gap-1.5 text-sm font-normal leading-normal"
      :class="{ 'zf-file-summary__stats--stale': ready && refreshDim }"
      role="status"
      aria-live="polite"
      :aria-label="statisticsLabel"
      :title="statisticsLabel"
    >
      <el-skeleton
        v-if="placeholderVisible"
        animated
        class="zf-file-summary__skeleton"
        aria-hidden="true"
      >
        <template #template>
          <el-skeleton-item variant="text" class="zf-file-summary__skeleton-item" />
          <el-skeleton-item variant="text" class="zf-file-summary__skeleton-item" />
          <el-skeleton-item variant="text" class="zf-file-summary__skeleton-item" />
        </template>
      </el-skeleton>
      <template v-else-if="ready">
        <span v-if="onlyStorages && !aligned" class="truncate text-primary">
          {{ counts.storages }} 个存储源
        </span>
        <template v-else>
          <div class="flex shrink-0 items-center gap-1 whitespace-nowrap tabular-nums">
            <span class="zf-file-summary__state w-6 text-xs leading-normal text-regular">
              {{ selectStatistics.isSelected ? '已选' : '全部' }}
            </span>
            <span class="zf-file-summary__total text-sm font-medium leading-normal text-primary">{{
              displayedTotal
            }}</span>
            <span
              class="text-xs leading-normal text-regular"
              :class="{ 'zf-file-summary__unit': !onlyStorages }"
              >{{ onlyStorages ? '个存储源' : '项' }}</span
            >
          </div>
          <div
            v-if="!onlyStorages"
            class="zf-file-summary__breakdown flex min-w-0 items-center gap-3 overflow-x-auto whitespace-nowrap border-l border-border-light pl-2 text-sm tabular-nums leading-normal"
          >
            <span class="zf-file-summary__kind flex shrink-0 items-center">
              <SiteFileIcon
                name="file-type-file"
                class="zf-file-summary__icon size-4"
                aria-hidden="true"
              />
              <span class="font-medium text-primary">{{ displayedCounts.files }}</span>
              <span class="hidden text-xs leading-normal text-regular lg:inline">文件</span>
            </span>
            <span class="zf-file-summary__kind flex shrink-0 items-center">
              <SiteFileIcon
                name="file-type-folder"
                class="zf-file-summary__icon size-4"
                aria-hidden="true"
              />
              <span class="font-medium text-primary">{{ displayedCounts.folders }}</span>
              <span class="hidden text-xs leading-normal text-regular lg:inline">文件夹</span>
            </span>
          </div>
          <button
            v-if="selectStatistics.isSelected"
            type="button"
            class="zf-btn-action zf-file-summary__clear flex size-7 shrink-0 items-center justify-center rounded-zf-md border-0 bg-transparent p-1 text-secondary transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
            aria-label="取消选择"
            title="取消选择"
            @click="clearSelection"
          >
            <i-heroicons-x-mark class="size-4" aria-hidden="true" />
          </button>
        </template>
      </template>
    </div>
    <FileGalleryToolbar
      v-if="fileDataStore.imgMode"
      class="order-3 w-full border-t border-border-light pt-2 lg:order-2 lg:w-auto lg:border-t-0 lg:pt-0"
    />
    <FileViewSwitcher
      class="order-2 ml-auto lg:order-3"
      :class="{ 'lg:border-l lg:border-border-light lg:pl-3': fileDataStore.imgMode }"
    />
  </div>
</template>

<style scoped>
.zf-file-summary {
  min-height: 68px;
  padding-block: 10px;
  padding-left: var(--zf-file-gutter, 0.5rem);
  padding-right: var(--zf-file-gutter, 0.75rem);
}

/* 勾选框宽 14px，目录文档按钮宽 32px。让两者中心重合，保留完整点击区域。 */
.zf-file-summary--aligned {
  column-gap: 9px;
}

.zf-file-summary--aligned :deep(.file-readme-dialog-wrapper:first-child),
.zf-file-summary--aligned :deep(.zf-file-index__summary-icon:first-child) {
  margin-left: -9px;
}

.zf-file-summary--aligned :deep(.zf-file-tree__trigger:first-child) {
  margin-left: -3px;
}

.zf-file-summary__stats {
  height: 46px;
  container-type: inline-size;
  -webkit-font-smoothing: auto;
  -moz-osx-font-smoothing: auto;
}

.zf-file-summary__kind {
  gap: 5px;
}

.zf-file-summary__stats {
  transition: opacity 0.2s ease;
}

.zf-file-summary__stats--stale {
  opacity: 0.42;
}

.zf-file-summary__skeleton {
  @apply flex items-center gap-3;
}

.zf-file-summary__skeleton-item {
  @apply h-3.5 w-14;
}

@media (max-width: 600px) {
  .zf-file-summary {
    min-height: 64px;
    padding-block: 8px;
  }

  .zf-file-summary__state,
  .zf-file-summary__total {
    @apply w-auto text-sm leading-5;
  }

  .zf-file-summary__unit {
    display: none;
  }

  .zf-file-summary__breakdown {
    gap: 6px;
    padding-left: 6px;
    font-size: 12px;
  }

  .zf-file-summary__kind {
    gap: 3px;
  }

  .zf-file-summary__icon {
    width: 14px;
    height: 14px;
  }

  .zf-file-summary__clear {
    width: 22px;
    padding: 2px;
  }
}
@container (max-width: 139px) {
  .zf-file-summary__breakdown {
    display: none;
  }
}
</style>
