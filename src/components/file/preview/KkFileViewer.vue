<template>
  <div class="relative flex h-full w-full items-center justify-center bg-page">
    <PreviewErrorState v-if="errorMessage" title="预览加载失败" :description="errorMessage" />

    <template v-else-if="iframeSrc">
      <PreviewLoadingState
        v-if="isLoading"
        class="absolute inset-0 z-10 bg-page"
        text="正在加载预览，请稍候…"
      />
      <iframe
        :key="iframeKey"
        :src="iframeSrc"
        width="100%"
        height="100%"
        frameborder="0"
        @load="handleIframeLoad"
      ></iframe>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watchEffect } from 'vue'
import PreviewErrorState from '~/components/file/preview/PreviewErrorState.vue'
import PreviewLoadingState from '~/components/file/preview/PreviewLoadingState.vue'
import useStorageConfigStore from '~/stores/storage-config'
import { buildKkFileViewUrl } from '~/utils/models/path'
import useKkFileViewOptions from '~/composables/file/useKkFileViewOptions'

const storageConfigStore = useStorageConfigStore()
const { getPreviewOptions } = useKkFileViewOptions()

const props = defineProps({
  url: {
    type: String,
    default: '',
  },
  name: {
    type: String,
    default: '',
  },
  path: {
    type: String,
    default: '',
  },
  time: {
    type: String,
    default: '',
  },
})

const isLoading = ref(true)
const errorMessage = ref('')
const iframeSrc = ref('')
const iframeKey = ref(0)
let reloadKey = 0
let loadTimer: ReturnType<typeof setTimeout> | undefined

const clearLoadTimer = () => {
  clearTimeout(loadTimer)
  loadTimer = undefined
}

// kkFileView 转码大文件可能耗时较久，设置兜底超时避免极端网络挂起时永久转圈
const LOAD_TIMEOUT = 30000

const handleIframeLoad = () => {
  isLoading.value = false
}

const loadPreview = (forceUpdatedCache = false) => {
  clearLoadTimer()
  isLoading.value = true
  errorMessage.value = ''
  iframeSrc.value = ''

  const kkFileViewUrl = storageConfigStore.globalConfig.kkFileViewUrl
  const fileUrl = props.url
  const originalFileName = props.name

  if (!kkFileViewUrl) {
    errorMessage.value = '预览服务地址未配置。'
    isLoading.value = false
    return
  }

  if (!fileUrl) {
    errorMessage.value = '文件地址无效，无法预览。'
    isLoading.value = false
    return
  }

  if (!originalFileName) {
    errorMessage.value = '无法生成预览地址。'
    isLoading.value = false
    return
  }

  const file = {
    name: originalFileName,
    url: fileUrl,
    path: props.path,
    time: props.time,
  }
  const finalUrl = buildKkFileViewUrl(file, kkFileViewUrl, {
    ...getPreviewOptions(),
    forceUpdatedCache,
  })

  if (!finalUrl) {
    errorMessage.value = '无法生成预览地址。'
    isLoading.value = false
    return
  }

  iframeSrc.value = finalUrl
  iframeKey.value = ++reloadKey
  loadTimer = setTimeout(() => {
    isLoading.value = false
  }, LOAD_TIMEOUT)
}

watchEffect((onCleanup) => {
  loadPreview()
  onCleanup(clearLoadTimer)
})

defineExpose({ refreshPreview: () => loadPreview(true) })
</script>
