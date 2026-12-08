<template>
  <ZDialog
    v-model="visible"
    show-full-btn
    top="5vh"
    width="90%"
    layout="canvas"
    class="zf-dialog-content-h80"
    :title="name"
    :show-footer="false"
  >
    <OfficeViewer v-if="visible" :file-name="name" />
  </ZDialog>
</template>

<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import OfficePreviewSkeleton from '~/components/file/preview/OfficePreviewSkeleton.vue'

const OfficeViewer = defineAsyncComponent({
  loader: () => import('~/components/file/preview/OfficeViewer.vue'),
  loadingComponent: OfficePreviewSkeleton,
})

import useOfficeViewerDialog from '~/composables/file/useOfficeViewerDialog'
const { visible, name } = useOfficeViewerDialog()
</script>
