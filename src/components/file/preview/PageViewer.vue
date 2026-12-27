<template>
  <ImagePreviewDialog v-if="viewer === 'image'" />
  <AudioPlayer v-else-if="viewer === 'audio'" />
  <VideoPlayer
    v-else-if="viewer === 'video'"
    v-model:sidebar-visible="showSidebar"
    :video-name="file.name"
  />
  <TextViewerDialog v-else-if="viewer === 'text'" />
  <PdfViewerDialog v-else-if="viewer === 'pdf'" />
  <KkFileViewerDialog v-else-if="viewer === 'kkfileview'" />
  <OfficeViewer v-else-if="viewer === 'office'" :file-name="file.name" />
  <ThreeDPreview v-else-if="viewer === 'three3d'" :file-name="file.name" :file-url="file.url" />
</template>

<script setup lang="ts">
import type { FileListItem } from '~/stores/file-data'
import { previewPageKey, previewFullscreenKey } from '~/composables/file/usePreviewPage'
import useMarkdownResourceContext from '~/composables/file/useMarkdownResourceContext'
import { concatPath } from '~/utils'
import PreviewDialogSkeleton from './PreviewDialogSkeleton.vue'

const ImagePreviewDialog = defineAsyncComponent(() => import('./ImagePreviewDialog.vue'))
const AudioPlayer = defineAsyncComponent(() => import('./AudioPlayer.vue'))
const VideoPlayer = defineAsyncComponent({
  loader: () => import('./VideoPlayer.vue'),
  loadingComponent: PreviewDialogSkeleton,
})
const TextViewerDialog = defineAsyncComponent(() => import('./TextViewerDialog.vue'))
const PdfViewerDialog = defineAsyncComponent(() => import('./PdfViewerDialog.vue'))
const KkFileViewerDialog = defineAsyncComponent(() => import('./KkFileViewerDialog.vue'))
const OfficeViewer = defineAsyncComponent({
  loader: () => import('./OfficeViewer.vue'),
  loadingComponent: PreviewDialogSkeleton,
})
const ThreeDPreview = defineAsyncComponent({
  loader: () => import('./ThreeDPreview.vue'),
  loadingComponent: PreviewDialogSkeleton,
})

const props = defineProps<{ file: FileListItem; viewer: string }>()
const emit = defineEmits<{ back: []; switch: [name: string] }>()
const showSidebar = useStorage<boolean>('zfile-video-sidebar-visible', true)
const file = props.file
const createMarkdownContext = useMarkdownResourceContext()
const fullscreen = inject(previewFullscreenKey)!

provide(previewPageKey, {
  file,
  fullscreen,
  visible: ref(true),
  name: ref(file.name),
  url: ref(file.url || ''),
  path: ref(file.path || ''),
  time: ref(file.time || ''),
  resourceContext: shallowRef(
    props.viewer === 'text' && /\.(md|markdown)$/i.test(file.name)
      ? createMarkdownContext(concatPath(file.path, file.name))
      : undefined
  ),
  backToDirectory: () => emit('back'),
  switchFile: (name) => emit('switch', name),
})
</script>
