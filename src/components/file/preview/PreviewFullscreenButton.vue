<template>
  <button
    type="button"
    :title="label"
    :aria-label="label"
    :aria-pressed="fullscreen"
    @click="fullscreen = !fullscreen"
  >
    <i-lucide-minimize v-if="fullscreen" class="size-[18px]" aria-hidden="true" />
    <i-lucide-maximize v-else class="size-[18px]" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { previewFullscreenKey } from '~/composables/file/usePreviewPage'
const fullscreen = inject(previewFullscreenKey)!
const label = computed(() => (fullscreen.value ? '退出全屏' : '全屏预览'))
</script>
