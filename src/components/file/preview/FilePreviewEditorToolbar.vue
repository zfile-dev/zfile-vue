<template>
  <div class="zf-text-tools" :class="{ 'zf-text-tools--modes': preview }" @mousedown.stop>
    <button
      v-if="format === 'markdown'"
      type="button"
      class="zf-btn-action zf-text-tools__button"
      :class="{ invisible: !preview?.markdownViewer }"
      :disabled="!preview?.markdownViewer?.rendered"
      :aria-expanded="preview?.markdownViewer?.outlineOpen"
      aria-label="切换文档目录"
      title="文档目录"
      @click="preview?.markdownViewer?.toggleOutline($event)"
    >
      <i-lucide-panel-left class="size-4" aria-hidden="true" />
      <span>目录</span>
    </button>

    <div
      v-if="preview && !storageConfigStore.isSharePreview"
      class="zf-text-tools__modes"
      role="group"
      aria-label="视图模式"
    >
      <el-tooltip
        v-for="item in preview.modeItems"
        :key="item.value"
        :content="storageConfigStore.textEditUnavailableReason"
        :disabled="!item.disabled || !storageConfigStore.textEditUnavailableReason"
        popper-class="max-w-xs"
        placement="bottom"
      >
        <span class="inline-flex">
          <button
            type="button"
            class="zf-btn-action zf-text-tools__button"
            :aria-pressed="preview.mode === item.value"
            :disabled="item.disabled"
            @click="preview.setMode(item.value)"
          >
            <component :is="item.icon" class="hidden size-4 sm:inline" aria-hidden="true" />
            {{ item.label }}
          </button>
        </span>
      </el-tooltip>
    </div>

    <FileCodeEditorToolbar
      v-if="editor || format === 'markdown'"
      :editor="editor"
      :readonly-reason="storageConfigStore.textEditUnavailableReason"
      :code-wrap="format === 'markdown' ? preview?.codeWrap : undefined"
      @update:code-wrap="setCodeWrap"
    />
  </div>
</template>

<script setup lang="ts">
import type FilePreviewEditor from './FilePreviewEditor.vue'
import type FileCodeEditor from '~/components/vue-codemirror/FileCodeEditor.vue'
import FileCodeEditorToolbar from '~/components/vue-codemirror/FileCodeEditorToolbar.vue'
import useStorageConfigStore from '~/stores/storage-config'

const storageConfigStore = useStorageConfigStore()
const props = defineProps<{
  preview?: InstanceType<typeof FilePreviewEditor>
  editor?: InstanceType<typeof FileCodeEditor>
  format: 'markdown' | 'html' | null
}>()

function setCodeWrap(value: boolean) {
  props.preview?.setCodeWrap(value)
}
</script>

<style scoped>
.zf-text-tools {
  @apply flex shrink-0 items-center gap-1 text-sm font-normal text-regular;
}

.zf-text-tools__modes {
  @apply flex items-center gap-0.5 border-r border-border-light pr-2;
}

.zf-text-tools__button {
  @apply relative inline-flex h-9 items-center justify-center gap-1.5 rounded-zf-md border-0 bg-transparent px-2 text-sm text-regular transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp enabled:hover:bg-zf-hover disabled:cursor-not-allowed disabled:opacity-50 sm:px-3;
}

.zf-text-tools__button[aria-pressed='true'],
.zf-text-tools__button[aria-expanded='true'] {
  @apply font-medium text-zp;
}

.zf-text-tools__button[aria-pressed='true']::after {
  content: '';
  @apply absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-current;
}

@media (max-width: 767px) {
  .zf-text-tools--modes {
    @apply w-full;
  }
  .zf-text-tools__modes {
    @apply mr-auto border-0 pr-0;
  }
}
</style>
