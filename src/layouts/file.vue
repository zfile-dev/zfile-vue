<template>
  <el-container v-if="loadedConfig">
    <el-header v-show="!previewFullscreen">
      <FileHeader />
    </el-header>
    <el-main :class="'el-main-' + activeLayout">
      <router-view />
    </el-main>
    <el-footer v-show="!previewFullscreen">
      <FileFooter />
    </el-footer>
    <DownloadTaskPanel v-if="downloadTaskPanelMounted" />
  </el-container>
</template>

<script setup lang="ts">
import { stripTrailingSlash } from '~/utils'
import { previewFullscreenKey } from '~/composables/file/usePreviewPage'
import { useActiveFileLayout } from '~/composables/file/useFilePageLayout'
import FileFooter from '~/components/layout/FileFooter.vue'
import FileHeader from '~/components/layout/FileHeader.vue'
const DownloadTaskPanel = defineAsyncComponent(
  () => import('~/components/common/DownloadTaskPanel.vue')
)
import useLazyMount from '~/composables/useLazyMount'
import MessageBox from '~/components/messageBox/messageBox'
import { loadGlobalSiteConfigReq } from '~/api/home/home'
import useDownloadTaskStore from '~/stores/download-task'
import { rememberGuestLoginRedirect } from '~/utils/login-redirect'
import { removeBootShell } from '~/utils/boot-shell'

import useStorageConfigStore from '~/stores/storage-config'

const toast = useToast()
const storageConfigStore = useStorageConfigStore()
const activeLayout = useActiveFileLayout()

import useGlobalConfigStore from '~/stores/global-config'
const globalConfigStore = useGlobalConfigStore()

const downloadTaskStore = useDownloadTaskStore()
const downloadTaskPanelMounted = useLazyMount(() => downloadTaskStore.visible)
onBeforeRouteLeave(async () => {
  if (!downloadTaskStore.isActive) return true
  try {
    await MessageBox.confirm('正在打包下载中，离开页面将中断下载任务。', '下载进行中', {
      confirmButtonText: '离开',
      cancelButtonText: '留在此页',
      type: 'warning',
    })
    downloadTaskStore.abort()
    return true
  } catch {
    return false
  }
})

onBeforeMount(() => {
  loadGlobalSiteSetting()
})

let router = useRouter()
let route = useRoute()
const previewFullscreen = ref(false)
provide(previewFullscreenKey, previewFullscreen)

let loadedConfig = ref(false)

interface GuestSiteConfig {
  secureLoginEntry?: unknown
  guest?: boolean
  guestHomepageScope?: string
  guestHomepageMode?: string
}

const isGuestSceneMatched = (scope: string, scene: unknown) => {
  if (!scene) {
    return false
  }
  return scope === 'all' || scope === scene
}

const getLoginPath = (config: GuestSiteConfig) => {
  const secureEntry =
    typeof config?.secureLoginEntry === 'string' ? config.secureLoginEntry.trim() : ''
  return secureEntry ? `/login/${encodeURIComponent(secureEntry)}` : '/login'
}

const rememberGuestRedirectIfNeeded = () => {
  const scene = route.meta?.guestScene
  if (scene !== 'share' && scene !== 'fileHome') {
    return
  }

  rememberGuestLoginRedirect(route.fullPath || route.path || '/')
}

const redirectToGuestLogin = (config: GuestSiteConfig) => {
  const redirect = route.fullPath || '/'
  const loginPath = getLoginPath(config)
  const target = router.resolve({
    path: loginPath,
    query: { redirect },
  }).href

  window.location.href = target
}

const redirectToGuestPage = () => {
  const base = stripTrailingSlash(globalConfigStore.zfileConfig.baseUrl)
  window.location.href = base + '/guest'
}

const redirectGuestIfNeeded = (config: GuestSiteConfig | null | undefined) => {
  if (!config?.guest) {
    return false
  }

  const scope = config.guestHomepageScope || 'fileHome'
  const scene = route.meta?.guestScene
  if (!isGuestSceneMatched(scope, scene)) {
    return false
  }

  rememberGuestRedirectIfNeeded()

  if (config.guestHomepageMode === 'redirectLogin') {
    redirectToGuestLogin(config)
    return true
  }

  redirectToGuestPage()
  return true
}

const loadGlobalSiteSetting = () => {
  loadGlobalSiteConfigReq()
    .then((res) => {
      if (!res.data.installed) {
        router.push('/install')
        return
      }
      storageConfigStore.updateGlobalConfig(res.data)

      if (redirectGuestIfNeeded(res.data)) {
        return
      }

      if (res.data.customAudioSuffix) {
        constant.fileTypeMap.audio = res.data.customAudioSuffix.split(',')
      }
      if (res.data.customImageSuffix) {
        constant.fileTypeMap.image = res.data.customImageSuffix.split(',')
      }
      if (res.data.customTextSuffix) {
        constant.fileTypeMap.text = res.data.customTextSuffix.split(',')
      }
      if (res.data.customVideoSuffix) {
        constant.fileTypeMap.video = res.data.customVideoSuffix.split(',')
      }
      if (res.data.customOfficeSuffix) {
        constant.fileTypeMap.office = res.data.customOfficeSuffix.split(',')
      }
      if (res.data.customKkFileViewSuffix) {
        constant.fileTypeMap.kkfileview = res.data.customKkFileViewSuffix.split(',')
      }
      loadedConfig.value = true
    })
    .catch((err) => {
      removeBootShell()
      if (err.message === 'Network Error') {
        toast.error('加载失败，无法连接到服务器，请联系管理员。')
      }
    })
}

watch(
  () => route.meta?.guestScene,
  () => {
    if (!loadedConfig.value) {
      return
    }
    redirectGuestIfNeeded(storageConfigStore.globalConfig)
  }
)
</script>

<style lang="scss" scoped>
.el-container {
  height: 100%;
  width: 100%;

  .el-header,
  .el-footer {
    color: var(--el-text-color-primary);
    padding: 0;
  }

  .el-header {
    height: auto;
    flex-shrink: 0;
  }

  .el-main {
    padding: 0;
    overflow-x: hidden;
  }

  .el-main-card {
    @apply bg-page;
  }

  .el-footer {
    height: auto;
    min-height: unset;
    padding: 0;
  }
}
</style>
