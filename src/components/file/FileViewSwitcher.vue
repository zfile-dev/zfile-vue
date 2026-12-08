<script setup lang="ts">
import useFileDataStore from '~/stores/file-data'
import useSetting from '~/composables/header/useSetting'
import useGalleryViewMode from '~/composables/file/useGalleryViewMode'
import useRouterData from '~/composables/useRouterData'
import useStorageConfigStore from '~/stores/storage-config'
import ListIcon from '~icons/heroicons/list-bullet'
import GridIcon from '~icons/heroicons/squares-2x2'
import GalleryIcon from '~icons/heroicons/photo'

type FileView = 'table' | 'card' | 'gallery'

const fileDataStore = useFileDataStore()
const { zfileSettingCache } = useSetting()
const { setGalleryModeManually } = useGalleryViewMode()
const storageConfigStore = useStorageConfigStore()
const { storageKey, routeRef } = useRouterData()
const galleryAvailable = computed(
  () =>
    !!storageKey.value &&
    (!routeRef.value?.params?.shareKey || !!storageConfigStore.folderConfig?.permission?.preview)
)
const activeView = computed(() =>
  fileDataStore.imgMode && galleryAvailable.value ? 'gallery' : zfileSettingCache.value.view.type
)
const options = [
  { value: 'table', label: '列表', icon: ListIcon },
  { value: 'card', label: '网格', icon: GridIcon },
  { value: 'gallery', label: '画廊', icon: GalleryIcon },
] satisfies { value: FileView; label: string; icon: typeof ListIcon }[]

const switchView = (value: FileView) => {
  if (value === 'gallery') {
    setGalleryModeManually(true)
    return
  }
  zfileSettingCache.value.view.type = value
  setGalleryModeManually(false)
}
</script>

<template>
  <div
    class="zf-file-view-switcher zf-file-view-switcher--segmented inline-flex shrink-0 items-center rounded-zf-md border p-0.5"
    role="group"
    aria-label="文件视图"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="zf-file-view-switcher__seg-btn flex size-7 items-center justify-center rounded-zf-sm border-0 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp disabled:cursor-not-allowed disabled:opacity-40"
      :class="
        activeView === option.value
          ? 'zf-file-view-switcher__seg-btn--active text-primary'
          : 'bg-transparent text-secondary hover:bg-zf-hover hover:text-primary'
      "
      :aria-label="option.label"
      :title="option.label"
      :aria-pressed="activeView === option.value"
      :disabled="option.value === 'gallery' && !galleryAvailable"
      :data-testid="`file-view-${option.value}`"
      @click="switchView(option.value)"
    >
      <component :is="option.icon" class="size-4" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped>
.zf-file-view-switcher--segmented {
  background-color: var(--zf-segment-track-bg);
  border-color: var(--zf-segment-track-border);
}

.zf-file-view-switcher__seg-btn--active {
  background-color: var(--zf-segment-thumb-bg);
  box-shadow: var(--zf-segment-thumb-shadow);
}
</style>
