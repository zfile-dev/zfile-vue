<template>
  <div class="relative h-full w-full">
    <OfficePreviewSkeleton v-if="previewState === 'loading'" class="absolute inset-0 z-10" />
    <PreviewErrorState
      v-if="previewState === 'error'"
      tone="warning"
      :title="previewErrorTitle"
      :description="previewErrorMessage"
    >
      <template #actions>
        <el-button
          v-if="previewError?.configuration && isAdmin"
          type="primary"
          @click="goToOnlyOfficeSettings"
        >
          <i-heroicons-cog-6-tooth class="h-4 w-4" />
          <span>前往设置</span>
        </el-button>
        <el-button @click="retryPreview">
          <i-heroicons-arrow-path class="h-4 w-4" />
          <span>重试</span>
        </el-button>
      </template>
    </PreviewErrorState>
    <div v-show="previewState === 'ready'" id="office-body" class="h-full w-full"></div>
  </div>
</template>

<script setup lang="ts">
import OfficePreviewSkeleton from '~/components/file/preview/OfficePreviewSkeleton.vue'
import PreviewErrorState from '~/components/file/preview/PreviewErrorState.vue'
import useStorageConfigStore from '~/stores/storage-config'
import {
  getOnlyOfficeConfigTokenReq,
  getShareOnlyOfficeConfigTokenReq,
} from '~/api/home/only-office'
import useRouterData from '~/composables/useRouterData'
import { concatPath, getParentPath } from '~/utils'
import { getErrorCode } from '~/utils/http-error'
import { normalizeRouteValue } from '~/utils/route-value'
import useFilePwd from '~/composables/file/useFilePwd'
import useFileDataStore from '~/stores/file-data'
import useShareData from '~/composables/share/useShareData'
import { getExtension } from '~/extensions/registry'

let { getPathPwd } = useFilePwd()
let { sharePassword, getShareFolderPassword } = useShareData()
const storageConfigStore = useStorageConfigStore()
const fileDataStore = useFileDataStore()
let route = useRoute()
let router = useRouter()

let { storageKey, currentPath } = useRouterData()

const props = defineProps({
  fileName: {
    type: String,
    default: '',
  },
})

interface OfficeFileInfo {
  shareKey?: string
  storageKey?: string
  path: string
  password?: string
  sharePassword?: string
  folderPassword?: string
}

interface OnlyOfficeDocEditor {
  refreshHistory: (data: unknown) => void
  setHistoryData: (data: unknown) => void
  destroyEditor?: () => void
}

interface OnlyOfficeEditorConfig {
  events?: Record<string, unknown>
  [key: string]: unknown
}

const previewState = ref('loading')
const previewError = ref<{ configuration: boolean } | null>(null)
const isAdmin = computed(() => Boolean(storageConfigStore.loginInfo.isAdmin))

// OnlyOffice 编辑器实例，非响应式（DocEditor 是外部复杂对象，不能交给 Vue 代理）
let docEditor: OnlyOfficeDocEditor | null = null
let onlyOfficeScriptPromise: Promise<unknown> | null = null
let currentOfficeFileInfo: OfficeFileInfo | null = null
const officeHistory = getExtension('officeHistory')?.({
  getFileInfo: () => currentOfficeFileInfo,
  getEditor: () => docEditor,
  rebuildEditor: () => rebuildEditor(),
}) ?? { editorEvents: () => ({}) }
// 构建期间可能换文档或卸载，只接受当前序号的响应。
let editorBuildSeq = 0
let isUnmounted = false

const resolveFilePathAndName = () => {
  const rowPath = fileDataStore.currentClickRow?.path
  if (rowPath) {
    return concatPath(rowPath, props.fileName)
  }
  return concatPath(currentPath.value, props.fileName)
}

const resolveOfficeFileInfo = (): OfficeFileInfo | null => {
  const filePathAndName = resolveFilePathAndName()
  const fileParentPath = getParentPath(filePathAndName)
  const routeShareKey = normalizeRouteValue(route.params?.shareKey, '')
  if (routeShareKey) {
    return {
      shareKey: routeShareKey,
      path: filePathAndName,
      sharePassword: sharePassword.value || normalizeRouteValue(route.query?.pwd, ''),
      folderPassword: getShareFolderPassword(fileParentPath),
    }
  }

  const resolvedStorageKey = storageKey.value

  if (!resolvedStorageKey) {
    console.warn('[office-viewer] 缺少 storageKey，无法请求 OnlyOffice token', {
      fileName: props.fileName,
      routePath: route.fullPath,
      shareKey: route.params?.shareKey,
    })
    return null
  }

  return {
    storageKey: resolvedStorageKey,
    path: filePathAndName,
    password: getPathPwd(fileParentPath),
  }
}

const loadOfficeConfig = (fileInfo: OfficeFileInfo) => {
  if (fileInfo.shareKey) {
    return getShareOnlyOfficeConfigTokenReq(fileInfo)
  }
  return getOnlyOfficeConfigTokenReq(fileInfo)
}

const previewUnavailableMessage = '文档打开失败，请稍后重试。'
const previewConfigurationErrorCode = '41072'
const previewConfigurationMessage = '在线预览服务暂不可用，请稍后重试或联系管理员。'
const adminPreviewConfigurationMessage = 'OnlyOffice 无法打开该文档，请检查服务配置。'

const previewErrorTitle = computed(() => {
  if (!previewError.value?.configuration) {
    return '文件预览失败'
  }
  return isAdmin.value ? '在线预览服务不可用' : '文件暂时无法预览'
})
const previewErrorMessage = computed(() => {
  if (!previewError.value?.configuration) {
    return previewUnavailableMessage
  }
  return isAdmin.value ? adminPreviewConfigurationMessage : previewConfigurationMessage
})

const isPreviewConfigurationError = (error?: unknown) =>
  getErrorCode(error) === previewConfigurationErrorCode ||
  (error instanceof Error && error.message === 'OnlyOffice API script load failed')

const showPreviewUnavailable = (error?: unknown) => {
  destroyEditor()
  previewError.value = {
    configuration: isPreviewConfigurationError(error),
  }
  previewState.value = 'error'
}

const goToOnlyOfficeSettings = () => {
  router.push({
    path: '/admin/view-setting',
    query: { tab: 'service' },
  })
}

const retryPreview = () => {
  const fileInfo = resolveOfficeFileInfo()
  if (!fileInfo) {
    showPreviewUnavailable()
    return
  }
  loadAndBuildEditor(fileInfo)
}

const ensureOnlyOfficeScript = () => {
  if (typeof DocsAPI !== 'undefined') {
    return Promise.resolve()
  }
  if (!onlyOfficeScriptPromise) {
    const scriptUrl = concatPath(
      storageConfigStore.globalConfig.onlyOfficeUrl,
      'web-apps/apps/api/documents/api.js'
    )
    onlyOfficeScriptPromise = loadScript(scriptUrl).catch((error) => {
      onlyOfficeScriptPromise = null
      throw error
    })
  }
  return onlyOfficeScriptPromise
}

const buildEditor = (jsonObj: OnlyOfficeEditorConfig) => {
  jsonObj.events = {
    ...(jsonObj.events || {}),
    ...officeHistory.editorEvents(),
  }
  docEditor = new DocsAPI.DocEditor('office-body', jsonObj) // eslint-disable-line no-undef
}

const destroyEditor = () => {
  if (!docEditor) {
    return
  }
  if (docEditor.destroyEditor) {
    docEditor.destroyEditor()
  } else {
    const el = document.getElementById('office-body')
    if (el) {
      el.innerHTML = ''
    }
    console.warn('[OnlyOffice] docEditor.destroyEditor 不可用，已清空容器兜底')
  }
  docEditor = null
}

const loadAndBuildEditor = async (fileInfo: OfficeFileInfo) => {
  currentOfficeFileInfo = fileInfo
  const seq = ++editorBuildSeq
  previewError.value = null
  previewState.value = 'loading'
  try {
    const res = await loadOfficeConfig(fileInfo)
    if (isUnmounted || seq !== editorBuildSeq) {
      return
    }
    await ensureOnlyOfficeScript()
    if (isUnmounted || seq !== editorBuildSeq) {
      return
    }
    destroyEditor()
    previewState.value = 'ready'
    buildEditor(res.data)
  } catch (error) {
    if (isUnmounted || seq !== editorBuildSeq) {
      return
    }
    console.warn('[office-viewer] Office 预览初始化失败', { code: getErrorCode(error), error })
    showPreviewUnavailable(error)
  }
}

const rebuildEditor = () => {
  const fileInfo = resolveOfficeFileInfo()
  if (!fileInfo) {
    showPreviewUnavailable()
    return
  }
  loadAndBuildEditor(fileInfo)
}

onMounted(() => {
  const fileInfo = resolveOfficeFileInfo()
  if (!fileInfo) {
    showPreviewUnavailable()
    return
  }
  loadAndBuildEditor(fileInfo)
})

onUnmounted(() => {
  isUnmounted = true
  destroyEditor()
})

function loadScript(src: string) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const head = document.getElementsByTagName('head')[0]
    script.type = 'text/javascript'
    script.charset = 'UTF-8'
    script.src = src
    script.addEventListener('load', resolve, { once: true })
    script.addEventListener('error', () => reject(new Error('OnlyOffice API script load failed')), {
      once: true,
    })
    head.appendChild(script)
  })
}
</script>
