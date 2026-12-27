<template>
  <PreviewPageFrame
    :file="currentFile"
    :viewer="target?.key"
    :from-search="fromSearch"
    @back="backToDirectory"
  >
    <PreviewErrorState v-if="error" :title="error">
      <template #actions>
        <el-button v-if="!unsupported" type="primary" @click="emit('retry')">重试</el-button>
      </template>
    </PreviewErrorState>
    <PreviewLoadingState v-else-if="!target" class="h-full" text="正在打开文件…" />
    <PageViewer
      v-else
      :key="target.file.name"
      :file="target.file"
      :viewer="target.key"
      @back="backToDirectory"
      @switch="switchFile"
    />
  </PreviewPageFrame>
</template>

<script setup lang="ts">
import useStorageConfigStore from '~/stores/storage-config'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import {
  directoryLocation,
  previewErrors,
  previewLocation,
  resolvePageFile,
} from '~/utils/preview-page'
import { fileLoadErrorMode } from '~/composables/file/useFileViewError'
import { resolveFileUrls } from '~/composables/file/deferredUrls'
import useFilePreview from '~/composables/file/useFilePreview'
import PreviewErrorState from './PreviewErrorState.vue'
import PreviewLoadingState from './PreviewLoadingState.vue'
import PreviewPageFrame from './PreviewPageFrame.vue'
import PageViewer from './PageViewer.vue'

const props = defineProps<{
  pending: boolean
  ready: boolean
  failure?: string
  fromSearch?: boolean
}>()
const emit = defineEmits<{ retry: [] }>()
const route = useRoute()
const router = useRouter()
const config = useStorageConfigStore()
const data = useFileDataStore()
const { reportPreviewLog } = useFilePreview()
const target = shallowRef<{ file: FileListItem; key: string }>()
const error = ref('')
const currentFile = shallowRef<FileListItem>()
const unsupported = ref(false)
let previousTitle = ''
let lastReported: FileListItem | undefined

const backToDirectory = () => {
  const directory = directoryLocation(route)
  if (props.fromSearch || window.history.state?.back === router.resolve(directory).fullPath)
    router.back()
  else void router.replace(directory)
}

// 播放器已经完成切换，只替换地址，避免重建播放器、丢失进度。
const switchFile = (name: string) => {
  const viewer = target.value?.key
  if (!viewer || name === currentFile.value?.name) return
  const file = data.fileListSource.find((item) => item.type === 'FILE' && item.name === name)
  if (!file?.availablePreviewers?.some((item) => item.key === viewer)) return
  currentFile.value = file
  void router.replace(
    previewLocation(route, name, undefined, file.fileType === viewer ? undefined : viewer)
  )
}

watch(
  [
    () => props.pending,
    () => props.ready,
    () => props.failure,
    () => route.query.preview,
    () => route.query.viewer,
    () => config.folderConfig.permission.preview,
    () => data.fileListSource,
  ],
  async (_, __, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    error.value = ''
    unsupported.value = false
    if (props.pending || !props.ready || props.failure) {
      target.value = undefined
      currentFile.value = undefined
      if (!props.pending) error.value = props.failure || previewErrors.general
      return
    }
    const result = resolvePageFile(
      route,
      data.fileListSource,
      !!config.folderConfig.permission.preview
    )
    if (!result.file) {
      target.value = undefined
      currentFile.value = result.unsupported
      unsupported.value = !!result.unsupported
      error.value = result.error
      if (result.unsupported && config.folderConfig.permission.download) {
        try {
          await resolveFileUrls([result.unsupported], controller.signal)
        } catch {
          if (!controller.signal.aborted) {
            error.value = '未能获取文件下载地址'
            unsupported.value = false
          }
        }
      }
      return
    }
    const { file, key } = result
    const switched = target.value?.key === key && currentFile.value === file
    if (switched && lastReported === file) return
    currentFile.value = file
    if (!switched) {
      target.value = undefined
      try {
        await resolveFileUrls([file], controller.signal)
        if (controller.signal.aborted) return
        if (!file.url && key !== 'office') throw new Error()
      } catch (cause) {
        if (controller.signal.aborted) return
        const mode = fileLoadErrorMode(cause)
        error.value = mode === 'general' ? '未能获取文件预览地址' : previewErrors[mode]
        return
      }
      data.updateCurrentClickRow(file)
      target.value = { file, key }
    }
    if (!previousTitle) previousTitle = document.title
    document.title = file.name + ' | ' + config.globalConfig.siteName
    lastReported = file
    reportPreviewLog(file)
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  if (previousTitle) document.title = previousTitle
})
</script>
