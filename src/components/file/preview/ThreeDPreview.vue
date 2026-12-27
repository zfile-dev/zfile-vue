<template>
  <div ref="el" class="zf-3d-preview" :class="{ 'zf-3d-preview--page': page }">
    <div class="mb-1 shrink-0 self-end">
      <span>背景颜色：</span>
      <el-color-picker v-model="color" show-alpha :predefine="predefineColors" />
    </div>
    <Vue3dLoader
      v-if="loadFinish"
      :key="resizeCount"
      :enable-draco="true"
      draco-dir="/draco/gltf/"
      class="zf-3d-preview__canvas"
      :file-type="fileSuffix"
      :mtl-path="mtlPath"
      :background-color="color"
      :file-path="fileLinkUrl"
    >
    </Vue3dLoader>
  </div>
</template>

<script setup lang="ts">
import { useResizeObserver, useStorage } from '@vueuse/core'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'

import { resolveFileUrls } from '~/composables/file/deferredUrls'
import usePreviewPage from '~/composables/file/usePreviewPage'
const page = usePreviewPage()

defineOptions({ name: 'ThreeDPreview' })

const toast = useToast()
const el = ref(null)
const resizeCount = ref(0)

useResizeObserver(el, () => {
  resizeCount.value++
})

import { getFileNameIgnoreExt, getFileSuffix } from '~/utils'
import { vue3dLoader as Vue3dLoader } from 'vue-3d-loader'

import useRouterData from '~/composables/useRouterData'
const route = useRoute()
let { storageKey, currentPath } = useRouterData()

import useFileDataStore from '~/stores/file-data'
const fileDataStore = useFileDataStore()

import useFileLink from '~/composables/file/useFileLink'
let { batchGetFilePathLink } = useFileLink()

const loadFinish = ref(false)
let mtlPath = ref()

const props = defineProps({
  fileUrl: {
    type: String,
    default: '',
  },
  fileName: {
    type: String,
    default: '',
  },
})

onMounted(() => {
  init()
})

let fileSuffix = getFileSuffix(props.fileName)
let fileLinkUrl = ref()

const resolveFilePath = () => {
  return (fileDataStore.currentClickRow?.path as string) || currentPath.value
}

const resolvePreviewStorageKey = () => {
  return String(storageKey.value || '')
}

const materialRequest = new AbortController()

const init = async () => {
  const materialName = (getFileNameIgnoreExt(props.fileName) + '.mtl').toLowerCase()
  const material =
    fileSuffix === 'obj'
      ? fileDataStore.fileListSource.find(
          (item) => item.type === 'FILE' && item.name.toLowerCase() === materialName
        )
      : undefined

  // 直达预览页没有列表选区，分享也只能使用本次授权目录返回的资源。
  if (page) {
    if (material) {
      try {
        await resolveFileUrls([material], materialRequest.signal)
        mtlPath.value = material.url
      } catch {
        if (materialRequest.signal.aborted) return
        toast.warning('材质文件加载失败，仅显示模型')
      }
    }
    fileLinkUrl.value = props.fileUrl
    loadFinish.value = true
    return
  }

  const filePath = resolveFilePath()
  const resolvedStorageKey = resolvePreviewStorageKey()
  const loadPathLinkFiles = [{ path: filePath, name: props.fileName }]
  if (material) loadPathLinkFiles.push({ path: filePath, name: material.name })

  if (!resolvedStorageKey) {
    console.warn('[3d-preview] 缺少 storageKey，无法生成模型直链', {
      fileName: props.fileName,
      filePath,
      routePath: route.fullPath,
      shareKey: route.params?.shareKey,
    })
    toast.warning('未获取到存储源信息，无法进行 3D 预览')
    loadFinish.value = true
    return
  }

  try {
    let generateLinkResult = await batchGetFilePathLink(loadPathLinkFiles, resolvedStorageKey)
    if (generateLinkResult.length > 0) {
      fileLinkUrl.value = generateLinkResult[0]
      if (generateLinkResult.length > 1) {
        mtlPath.value = generateLinkResult[1]
      }
    } else {
      console.warn('[3d-preview] 生成模型直链结果为空，无法预览', {
        fileName: props.fileName,
        filePath,
        storageKey: resolvedStorageKey,
      })
      toast.warning('加载文件直链失败，无法进行 3D 预览')
    }
  } catch (error) {
    console.error('[3d-preview] 生成模型直链失败', {
      fileName: props.fileName,
      filePath,
      storageKey: resolvedStorageKey,
      routePath: route.fullPath,
      error,
    })
    toast.error('加载文件直链失败，无法进行 3D 预览')
  }

  loadFinish.value = true
}

onUnmounted(() => {
  materialRequest.abort()
  mtlPath.value = null
})

const color = useStorage('zfile-3d-color', '#ffffff')
registerUserPreference({ key: 'zfile-3d-color', ref: color })

const predefineColors = ref([
  '#ff4500',
  '#ff8c00',
  '#ffd700',
  '#90ee90',
  '#00ced1',
  '#1e90ff',
  '#c71585',
  'rgba(255, 69, 0, 0.68)',
  'rgb(255, 120, 0)',
  'hsv(51, 100, 98)',
  'hsva(120, 40, 94, 0.5)',
  'hsl(181, 100%, 37%)',
  'hsla(209, 100%, 56%, 0.73)',
  '#c7158577',
])
</script>

<style scoped>
.zf-3d-preview {
  @apply flex min-h-0 flex-col;
}

.zf-3d-preview__canvas {
  height: 75vh;
}

.zf-3d-preview--page,
.zf-3d-preview--page .zf-3d-preview__canvas,
:global(.zf-3d-preview-dialog.zf-dialog--fullscreen .zf-3d-preview),
:global(.zf-3d-preview-dialog.zf-dialog--fullscreen .zf-3d-preview__canvas) {
  @apply min-h-0 flex-1;
}

.zf-3d-preview--page .zf-3d-preview__canvas,
:global(.zf-3d-preview-dialog.zf-dialog--fullscreen .zf-3d-preview__canvas) {
  height: auto;
}
</style>
