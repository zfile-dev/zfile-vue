<template>
  <ZDialog
    v-model="visible"
    show-full-btn
    dialog-class="zf-preview-dialog zf-text-viewer-dialog__dialog zf-dialog-fill"
    body-class="zf-text-viewer-dialog__body"
    top="5vh"
    layout="canvas"
    :title="name"
    width="90%"
    :show-footer="false"
    :before-close="handleBeforeClose"
  >
    <template #header>
      <div class="zf-preview-dialog__header">
        <span class="zf-preview-dialog__filename" :title="name">{{ name }}</span>
        <FilePreviewEditorToolbar
          v-if="previewFormat && mdEditableRef?.mode"
          :editor="mdEditableRef"
          :format="previewFormat"
          class="zf-preview-dialog__toolbar"
        />
      </div>
    </template>
    <TextViewer
      v-if="visible && !previewFormat"
      ref="textRef"
      class="px-4"
      :file-name="name"
      :file-url="url"
    />
    <FilePreviewEditor
      v-if="visible && previewFormat"
      ref="mdEditableRef"
      class="px-4"
      :file-name="name"
      :file-url="url"
      :format="previewFormat"
      :resource-context="resourceContext"
    />
  </ZDialog>
</template>

<script setup lang="ts">
import type TextViewerComponent from '~/components/file/preview/TextViewer.vue'
import type FilePreviewEditorComponent from '~/components/file/preview/FilePreviewEditor.vue'
import { ref, computed } from 'vue'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import PreviewDialogSkeleton from '~/components/file/preview/PreviewDialogSkeleton.vue'
import MessageBox from '~/components/messageBox/messageBox'

const loadFilePreviewEditorToolbar = () =>
  import('~/components/file/preview/FilePreviewEditorToolbar.vue')
const FilePreviewEditorToolbar = defineAsyncComponent(loadFilePreviewEditorToolbar)
const TextViewer = defineAsyncComponent({
  loader: () => import('~/components/file/preview/TextViewer.vue'),
  loadingComponent: PreviewDialogSkeleton,
})
const FilePreviewEditor = defineAsyncComponent({
  loader: () => {
    void loadFilePreviewEditorToolbar()
    return import('~/components/file/preview/FilePreviewEditor.vue')
  },
  loadingComponent: PreviewDialogSkeleton,
})

import useTextViewerDialog from '~/composables/file/useTextViewerDialog'
const { visible, name, url, resourceContext } = useTextViewerDialog()

const mdEditableRef = ref<InstanceType<typeof FilePreviewEditorComponent>>()
const textRef = ref<InstanceType<typeof TextViewerComponent>>()
const isConfirming = ref(false)

const previewFormat = computed(() => {
  if (/\.(md|markdown)$/i.test(name.value)) return 'markdown'
  if (/\.(html|htm)$/i.test(name.value)) return 'html'
  return null
})

const handleBeforeClose = (done: () => void) => {
  const activeRef = previewFormat.value ? mdEditableRef.value : textRef.value
  if (!activeRef?.isDirty?.()) {
    done()
    return
  }

  if (isConfirming.value) return
  isConfirming.value = true
  MessageBox.confirm('当前文件有未保存的修改，确定要关闭吗？未保存的内容将丢失。', '关闭文件', {
    confirmButtonText: '确定关闭',
    cancelButtonText: '继续编辑',
    type: 'warning',
  })
    .then(done)
    .catch((reason) => {
      if (reason !== 'cancel' && reason !== 'close') {
        console.error('[TextViewerDialog] 关闭确认失败', reason)
      }
    })
    .finally(() => {
      isConfirming.value = false
    })
}
</script>

<style scoped lang="scss">
@use './preview-dialog-shared.scss' as *;

:global(.zf-text-viewer-dialog__body) {
  @apply p-0;
}
</style>
