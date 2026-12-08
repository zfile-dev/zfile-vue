<script setup lang="ts">
import FileTypeIcon from '~/components/FileTypeIcon.vue'
import useFileSelect from '~/composables/file/useFileSelect'
import useFileInteractionConfig from '~/composables/file/useFileInteractionConfig'
import useSelectionBarOverlay from '~/composables/file/useSelectionBarOverlay'
import useUiLayoutStore from '~/stores/ui-layout'
import { fileSizeFormat } from '~/utils'

const { selectRows, selectFiles, selectFolders, selectStatistics, clearSelection } = useFileSelect()
const { toolbarEnabled } = useFileInteractionConfig()

const uiLayout = useUiLayoutStore()
const positionStyle = computed(() => {
  if (uiLayout.audioDockHeight <= 0) return {}
  return {
    bottom: `calc(1rem + env(safe-area-inset-bottom) + ${uiLayout.audioDockHeight}px)`,
  }
})

const shouldShow = computed(
  () => toolbarEnabled.value !== true && selectStatistics.value.isSelected
)

const selectedFileSize = computed(() =>
  selectFiles.value.reduce((sum, file) => sum + (file.size > 0 ? file.size : 0), 0)
)
const selectedFileSizeText = computed(() =>
  selectedFileSize.value > 0 ? fileSizeFormat(selectedFileSize.value) : ''
)

const chipWrapperRef = ref<HTMLElement | null>(null)
useSelectionBarOverlay(chipWrapperRef, shouldShow)
</script>

<template>
  <teleport to="body">
    <transition name="zf-selection-chip-slide">
      <div
        v-if="shouldShow"
        ref="chipWrapperRef"
        class="bottom-safe-4 pointer-events-none fixed inset-x-4 z-modal flex justify-center"
        :style="positionStyle"
        role="status"
        :aria-label="`已选 ${selectRows.length} 项，其中文件 ${selectFiles.length} 个、文件夹 ${selectFolders.length} 个`"
      >
        <div
          class="zf-glass pointer-events-auto flex h-11 items-center gap-2.5 rounded-full border border-border-light pl-4 pr-2 shadow-xl dark:shadow-black/40"
        >
          <span class="flex items-baseline gap-1 text-xs text-secondary">
            已选
            <span class="text-base font-bold leading-none text-primary">
              {{ selectRows.length }}
            </span>
            项
          </span>
          <span class="h-4 w-px bg-border" />
          <span
            class="zf-tone--primary flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium"
          >
            <FileTypeIcon name="file-type-file" class="size-3.5" />
            {{ selectFiles.length }}
            <span class="hidden sm:inline">文件</span>
          </span>
          <span
            class="zf-tone--warning flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium"
          >
            <FileTypeIcon name="file-type-folder" class="size-3.5" />
            {{ selectFolders.length }}
            <span class="hidden sm:inline">文件夹</span>
          </span>
          <span
            v-if="selectedFileSizeText"
            class="hidden text-3xs text-placeholder md:inline"
            title="所选文件总大小（不含文件夹内文件）"
          >
            共 {{ selectedFileSizeText }}
          </span>
          <button
            type="button"
            class="flex size-6 items-center justify-center rounded-full border-0 bg-transparent text-placeholder transition-colors hover:bg-zf-hover hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
            aria-label="清除选择"
            @click="clearSelection"
          >
            <i-mdi-close class="size-3.5" />
          </button>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<style scoped>
.zf-selection-chip-slide-enter-active {
  transition:
    transform 0.4s cubic-bezier(0.19, 1, 0.22, 1),
    opacity 0.4s cubic-bezier(0.19, 1, 0.22, 1);
  transition-delay: 0.15s;
}

.zf-selection-chip-slide-leave-active {
  transition:
    transform 0.4s cubic-bezier(0.19, 1, 0.22, 1),
    opacity 0.4s cubic-bezier(0.19, 1, 0.22, 1);
}

.zf-selection-chip-slide-enter-from,
.zf-selection-chip-slide-leave-to {
  transform: translateY(120%) scale(0.95);
  opacity: 0;
}
</style>
