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
    class="zf-file-view-switcher inline-flex shrink-0 items-center"
    role="group"
    aria-label="文件视图"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="zf-file-view-switcher__button flex h-[34px] w-8 items-center justify-center rounded-zf-md border-0 bg-transparent text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp disabled:cursor-not-allowed disabled:opacity-40"
      :aria-label="option.label"
      :title="option.label"
      :aria-pressed="activeView === option.value"
      :disabled="option.value === 'gallery' && !galleryAvailable"
      :data-testid="`file-view-${option.value}`"
      @click="switchView(option.value)"
    >
      <span
        class="zf-file-view-switcher__icon flex h-[26px] w-7 items-center justify-center rounded-zf-md transition-colors"
      >
        <component :is="option.icon" class="size-4" aria-hidden="true" />
      </span>
    </button>
  </div>
</template>

<style scoped>
.zf-file-view-switcher__button:where(:enabled):hover .zf-file-view-switcher__icon {
  @apply bg-zf-hover text-primary;
}

.zf-file-view-switcher__button[aria-pressed='true'] .zf-file-view-switcher__icon {
  @apply text-zp;
  background-color: rgb(var(--zf-text-zp-rgb) / 0.12);
}
</style>
