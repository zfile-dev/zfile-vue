<template>
  <component
    :is="page ? PreviewPageTools : ZDialog"
    v-model="visible"
    show-full-btn
    dialog-class="zf-preview-dialog zf-pdf-viewer-dialog__dialog"
    body-class="zf-pdf-viewer-dialog__body"
    top="5vh"
    layout="canvas"
    class="zf-dialog-content-flex-col"
    :title="name"
    :show-footer="false"
  >
    <template #header>
      <div class="zf-preview-dialog__header">
        <span v-if="!page" class="zf-preview-dialog__filename" :title="name">{{ name }}</span>
        <PdfViewerToolbar
          v-if="pdfViewerRef"
          class="zf-preview-dialog__toolbar"
          :is-loading="pdfViewerRef.isLoading"
          :show-all-pages="pdfViewerRef.showAllPages"
          :page="pdfViewerRef.currentPage"
          :navigation-open="pdfViewerRef.navigationOpen"
          :page-count="pdfViewerRef.pageCount"
          :temp-page="pdfViewerRef.tempPage"
          :zoom-percent="pdfViewerRef.zoomPercent"
          @toggle-navigation="pdfViewerRef.toggleNavigation"
          @update:show-all-pages="pdfViewerRef.setShowAllPages"
          @update:temp-page="pdfViewerRef.setTempPage"
          @update:page="pdfViewerRef.setPage"
          @jump-to-page="pdfViewerRef.jumpToPage"
          @update-zoom="pdfViewerRef.updateZoom"
          @set-zoom="pdfViewerRef.setZoomPercent"
        />
      </div>
    </template>
    <PdfViewer v-if="visible" ref="pdfViewerRef" :file-name="name" :file-url="url" />
  </component>
</template>

<script setup lang="ts">
import usePreviewPage from '~/composables/file/usePreviewPage'
import PreviewPageTools from './PreviewPageTools.vue'
const page = usePreviewPage()
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import PreviewDialogSkeleton from '~/components/file/preview/PreviewDialogSkeleton.vue'
import type PdfViewerComponent from '~/components/file/preview/PdfViewer.vue'

const loadPdfViewerToolbar = () => import('~/components/file/preview/PdfViewerToolbar.vue')
const PdfViewerToolbar = defineAsyncComponent(loadPdfViewerToolbar)
const PdfViewer = defineAsyncComponent({
  loader: () => {
    void loadPdfViewerToolbar()
    return import('~/components/file/preview/PdfViewer.vue')
  },
  loadingComponent: PreviewDialogSkeleton,
})

import usePdfViewerDialog from '~/composables/file/usePdfViewerDialog'
const { visible, name, url } = page ?? usePdfViewerDialog()
const pdfViewerRef = ref<InstanceType<typeof PdfViewerComponent> | null>(null)
</script>

<style scoped lang="scss">
@use './preview-dialog-shared.scss' as *;

:global(.zf-pdf-viewer-dialog__dialog) {
  @apply overflow-hidden;
  width: min(1200px, 92vw);
}

:global(.zf-pdf-viewer-dialog__body) {
  @apply flex h-[80vh] min-h-0 flex-col;
}

:global(.zf-pdf-viewer-dialog__dialog.zf-dialog--fullscreen .zf-pdf-viewer-dialog__body) {
  height: auto;
}
</style>
