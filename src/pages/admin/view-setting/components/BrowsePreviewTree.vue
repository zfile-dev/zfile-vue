<template>
  <aside
    :class="mobile ? 'zf-browse-preview-tree--drawer' : 'zf-browse-preview-tree--rail'"
    :data-preview-target="mobile ? undefined : 'tree'"
    :aria-label="mobile ? undefined : '目录树示例'"
  >
    <div class="mb-2 flex items-center gap-1.5 font-semibold text-primary">
      <i-lucide-folder-tree
        class="size-4 shrink-0"
        data-preview-anchor="horizontal"
        aria-hidden="true"
      />
      目录树
      <button
        ref="closeButton"
        type="button"
        class="zf-icon-btn zf-icon-btn--sm ml-auto"
        :aria-label="mobile ? '关闭目录树' : '收起目录树'"
        @click="emit('close')"
      >
        <i-heroicons-x-mark v-if="mobile" class="size-4" aria-hidden="true" />
        <i-lucide-panel-left-close v-else class="size-4" aria-hidden="true" />
      </button>
    </div>
    <div class="space-y-1" aria-hidden="true">
      <div class="zf-browse-preview-tree__node">
        <i-heroicons-chevron-down class="size-3" />
        <i-heroicons-home class="size-4" />
        <span>根目录</span>
      </div>
      <div class="zf-browse-preview-tree__node ml-2 rounded-zf-sm bg-zp/10 font-medium text-zp">
        <i-heroicons-chevron-down class="size-3" />
        <FileTypeIcon name="file-type-root" class="size-4" />
        <span class="truncate">本地存储</span>
      </div>
      <div
        v-for="folder in previewFolders"
        :key="folder.name"
        class="zf-browse-preview-tree__node ml-4"
      >
        <i-heroicons-chevron-right class="size-3" />
        <FileTypeIcon name="file-type-folder" class="size-4" />
        <span class="truncate">{{ folder.name }}</span>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import { previewFolders } from '../view-preview-files'

defineProps<{ mobile: boolean }>()
const emit = defineEmits<{ close: [] }>()
const closeButton = useTemplateRef('closeButton')
defineExpose({ focusClose: () => closeButton.value?.focus({ preventScroll: true }) })
</script>

<style scoped>
.zf-browse-preview-tree--rail {
  @apply w-32 shrink-0 border-r border-border-light bg-surface p-3;
}
.zf-browse-preview-tree--drawer {
  @apply relative h-full max-w-xs overflow-auto bg-surface p-4 shadow-zf-popover;
  width: 86%;
}
.zf-browse-preview-tree__node {
  @apply grid min-w-0 items-center gap-1 px-1 py-1.5;
  grid-template-columns: 0.75rem 1rem minmax(0, 1fr);
}
</style>
