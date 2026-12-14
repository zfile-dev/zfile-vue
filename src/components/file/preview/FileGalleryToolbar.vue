<template>
  <div class="zf-gallery__toolbar flex min-w-0 items-center gap-3">
    <ZFilterSegment
      v-model="fileScope"
      :options="scopeOptions"
      :responsive="false"
      aria-label="画廊文件范围"
      data-testid="gallery-file-scope"
    />
    <button
      type="button"
      class="zf-btn-action ml-auto flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-zf-md border bg-surface px-2 text-xs transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp lg:ml-0"
      :class="settingsOpen ? 'border-zp text-zp' : 'border-border-light text-primary'"
      :aria-expanded="settingsOpen"
      aria-label="画廊设置"
      title="画廊设置"
      data-testid="gallery-preview-settings"
      @click="gallery.settingsOpen = !settingsOpen"
    >
      <i-heroicons-adjustments-horizontal class="size-4" aria-hidden="true" />
      <span class="hidden xl:inline">画廊设置</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import useSetting from '~/composables/header/useSetting'
import ZFilterSegment from '~/components/ZFilterSegment.vue'

const { zfileSettingCache } = useSetting()
const gallery = computed(() => zfileSettingCache.value.gallery)
const settingsOpen = computed(() => gallery.value.settingsOpen)
const scopeOptions = [
  { value: 'images', label: '仅图片' },
  { value: 'all', label: '全部文件' },
]
const fileScope = computed({
  get: () => (gallery.value.showNonImageFile ? 'all' : 'images'),
  set: (value: string | number) => {
    gallery.value.showNonImageFile = value === 'all'
  },
})
</script>
