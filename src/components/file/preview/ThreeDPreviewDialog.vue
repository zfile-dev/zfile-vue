<template>
  <ZDialog
    v-model="visible"
    show-full-btn
    :close-on-press-escape="false"
    top="5vh"
    width="90%"
    layout="canvas"
    dialog-class="zf-3d-preview-dialog zf-dialog-content-flex-col"
    :title="name"
    :show-footer="false"
  >
    <ThreeDPreview v-if="visible" :file-name="name" :file-url="url" />
  </ZDialog>
</template>

<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import PreviewDialogSkeleton from '~/components/file/preview/PreviewDialogSkeleton.vue'

const ThreeDPreview = defineAsyncComponent({
  loader: () => import('~/components/file/preview/ThreeDPreview.vue'),
  loadingComponent: PreviewDialogSkeleton,
})

import useThreeDPreviewDialog from '~/composables/file/useThreeDPreviewDialog'
const { visible, name, url } = useThreeDPreviewDialog()
</script>
