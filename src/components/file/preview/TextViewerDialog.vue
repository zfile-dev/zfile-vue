<template>
  <component
    :is="page ? PreviewPageTools : ZDialog"
    v-model="visible"
    show-full-btn
    dialog-class="zf-text-viewer-dialog__dialog zf-dialog-fill"
    :title-class="previewFormat ? 'zf-text-heading--modes' : ''"
    body-class="zf-text-viewer-dialog__body"
    top="5vh"
    layout="canvas"
    :title="name"
    width="90%"
    :show-footer="false"
    :before-close="handleBeforeClose"
  >
    <template #header>
      <div class="zf-text-heading">
        <div v-if="!page" class="zf-text-heading__file">
          <SiteFileIcon :file-name="name" :name="fileIcon" class="size-6 shrink-0" />
          <div class="min-w-0">
            <el-popover trigger="click" placement="bottom-start" width="min(320px, 85vw)">
              <template #reference>
                <button
                  type="button"
                  class="block max-w-full truncate text-left text-sm font-semibold leading-5 text-primary hover:text-zp sm:text-base"
                  :title="name"
                  :aria-label="'查看完整文件名 ' + name"
                >
                  {{ name }}
                </button>
              </template>
              <span class="break-all">{{ name }}</span>
            </el-popover>
            <div v-if="storageConfigStore.isSharePreview" class="text-xs leading-4 text-secondary">
              只读预览
            </div>
            <div
              v-else-if="codeEditor"
              class="flex items-center gap-2 text-xs leading-4 text-secondary"
            >
              <span
                v-if="codeEditor.encodingHint"
                :title="codeEditor.encodingHint"
                :class="{ 'text-warning': codeEditor.encodingFallback }"
                >{{ codeEditor.config.encoding }}</span
              >
              <span v-if="codeEditor.encodingHint" aria-hidden="true">·</span>
              <span class="truncate">{{
                fileSizeFormat(codeEditor.fileSize, { zeroLabel: '0 B' })
              }}</span>
            </div>
          </div>
        </div>
        <span v-if="page && codeEditor" class="shrink-0 text-xs text-secondary max-sm:hidden">{{
          codeEditor.config.encoding
        }}</span>
        <FilePreviewEditorToolbar
          v-if="codeEditor || mdEditableRef"
          class="zf-text-heading__tools"
          :preview="mdEditableRef"
          :editor="codeEditor"
          :format="previewFormat"
        />
      </div>
    </template>
    <p
      v-if="codeEditor?.encodingFallback"
      role="status"
      class="shrink-0 px-4 py-1 text-xs text-warning"
    >
      未能识别编码，暂用 UTF-8。可在设置中切换。
    </p>
    <TextViewer
      v-if="visible && !previewFormat"
      ref="textRef"
      class="min-h-0 px-4"
      :file-name="name"
      :file-url="url"
    />
    <FilePreviewEditor
      v-if="visible && previewFormat"
      ref="mdEditableRef"
      class="min-h-0 px-4"
      :file-name="name"
      :file-url="url"
      :format="previewFormat"
      :resource-context="resourceContext"
    />
  </component>
</template>

<script setup lang="ts">
import { onBeforeRouteUpdate } from 'vue-router'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'
import type TextViewerComponent from '~/components/file/preview/TextViewer.vue'
import type FilePreviewEditorComponent from '~/components/file/preview/FilePreviewEditor.vue'
import { ref, computed } from 'vue'
import { fileSizeFormat, getFileIconName } from '~/utils'
import SiteFileIcon from '~/components/SiteFileIcon.vue'
import usePreviewPage from '~/composables/file/usePreviewPage'
import PreviewPageTools from './PreviewPageTools.vue'
const page = usePreviewPage()
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import PreviewDialogSkeleton from '~/components/file/preview/PreviewDialogSkeleton.vue'
import MessageBox from '~/components/messageBox/messageBox'

const loadFilePreviewEditorToolbar = () =>
  import('~/components/file/preview/FilePreviewEditorToolbar.vue')
const FilePreviewEditorToolbar = defineAsyncComponent(loadFilePreviewEditorToolbar)
const TextViewer = defineAsyncComponent({
  loader: () => {
    void loadFilePreviewEditorToolbar()
    return import('~/components/file/preview/TextViewer.vue')
  },
  loadingComponent: PreviewDialogSkeleton,
})
const FilePreviewEditor = defineAsyncComponent({
  loader: () => {
    void loadFilePreviewEditorToolbar()
    return import('~/components/file/preview/FilePreviewEditor.vue')
  },
  loadingComponent: PreviewDialogSkeleton,
})

import useStorageConfigStore from '~/stores/storage-config'
const storageConfigStore = useStorageConfigStore()
import useTextViewerDialog from '~/composables/file/useTextViewerDialog'
const { visible, name, url, resourceContext } = page ?? useTextViewerDialog()

const mdEditableRef = ref<InstanceType<typeof FilePreviewEditorComponent>>()
const textRef = ref<InstanceType<typeof TextViewerComponent>>()
const isConfirming = ref(false)

const previewFormat = computed(() => {
  if (/\.(md|markdown)$/i.test(name.value)) return 'markdown'
  if (/\.(html|htm)$/i.test(name.value)) return 'html'
  return null
})

const codeEditor = computed(() =>
  previewFormat.value ? mdEditableRef.value?.codeEditor : textRef.value?.codeEditor
)
const fileIcon = computed(() => 'file-type-' + getFileIconName({ type: 'FILE', name: name.value }))

if (page) {
  const confirmLeave = useUnsavedChangesGuard(computed(() => !!codeEditor.value?.isDirty))
  onBeforeRouteUpdate(confirmLeave)
}

const handleBeforeClose = (done: () => void) => {
  if (!codeEditor.value?.isDirty) {
    done()
    return
  }

  if (isConfirming.value) return
  isConfirming.value = true
  MessageBox.confirm('关闭后，未保存的修改将丢失。', '放弃修改并关闭文件？', {
    confirmButtonText: '放弃修改',
    danger: true,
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
.zf-text-heading {
  @apply flex min-w-0 flex-1 items-center gap-3;
}

.zf-text-heading__file {
  @apply flex min-w-0 flex-1 items-center gap-2.5;
}

@media (max-width: 767px) {
  :global(.zf-text-heading--modes .zf-text-heading) {
    @apply flex-wrap gap-y-1.5;
  }
  :global(.zf-text-heading--modes .zf-text-heading__file) {
    @apply basis-full pr-12;
  }
  :global(.zf-text-viewer-dialog__dialog .el-dialog__header) {
    position: relative;
  }
  :global(.zf-text-viewer-dialog__dialog .zf-dialog__title-btns) {
    @apply self-start;
  }
  :global(.zf-text-heading--modes + .zf-dialog__title-btns) {
    @apply absolute right-0;
    top: calc(10px + env(safe-area-inset-top, 0px));
  }
}

:global(.zf-text-viewer-dialog__body) {
  @apply p-0;
}
</style>
