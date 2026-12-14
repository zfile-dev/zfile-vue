<template>
  <ImagePreviewDialog v-if="image" />
  <TextViewerDialog v-if="text" />
  <PdfViewerDialog v-if="pdf" />
  <OfficeViewerDialog v-if="office" />
  <KkFileViewerDialog v-if="kk" />
  <ThreeDPreviewDialog v-if="model" />
</template>

<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import useLazyMount from '~/composables/useLazyMount'
import useImagePreviewDialog from '~/composables/file/useImagePreviewDialog'
import useTextViewerDialog from '~/composables/file/useTextViewerDialog'
import usePdfViewerDialog from '~/composables/file/usePdfViewerDialog'
import useOfficeViewerDialog from '~/composables/file/useOfficeViewerDialog'
import useKkFileViewDialog from '~/composables/file/useKkFileViewDialog'
import useThreeDPreviewDialog from '~/composables/file/useThreeDPreviewDialog'

const ImagePreviewDialog = defineAsyncComponent(() => import('./ImagePreviewDialog.vue'))
const TextViewerDialog = defineAsyncComponent(() => import('./TextViewerDialog.vue'))
const PdfViewerDialog = defineAsyncComponent(() => import('./PdfViewerDialog.vue'))
const OfficeViewerDialog = defineAsyncComponent(() => import('./OfficeViewerDialog.vue'))
const KkFileViewerDialog = defineAsyncComponent(() => import('./KkFileViewerDialog.vue'))
const ThreeDPreviewDialog = defineAsyncComponent(() => import('./ThreeDPreviewDialog.vue'))

const image = useLazyMount(useImagePreviewDialog().visible)
const text = useLazyMount(useTextViewerDialog().visible)
const pdf = useLazyMount(usePdfViewerDialog().visible)
const office = useLazyMount(useOfficeViewerDialog().visible)
const kk = useLazyMount(useKkFileViewDialog().visible)
const model = useLazyMount(useThreeDPreviewDialog().visible)
</script>
