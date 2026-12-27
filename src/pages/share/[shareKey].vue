<template>
  <FilePreviewPage
    v-if="previewPage && showFiles"
    :pending="loading"
    :failure="listFailure?.message"
    :ready="lastSuccessPath === (route.query.path || '/')"
    @retry="retryList"
  />
  <div
    v-else
    :class="showFiles ? pageBodyClass : 'zf-file-index__body h-full'"
    data-file-surface
    @contextmenu="showFileMenu"
  >
    <ShareHeroShell v-if="openingCardVisible" title="正在打开分享" role="status" aria-live="polite">
      <div class="mt-4 flex justify-center">
        <el-icon class="is-loading text-zp" :size="24" aria-hidden="true">
          <i-mdi-loading />
        </el-icon>
      </div>
    </ShareHeroShell>
    <ShareAccessPanel
      v-else-if="shareError?.editCode"
      v-model:code="retryInput"
      :error="retryInput === failedKey ? shareError : null"
      :submit-label="retrying ? '查找中…' : '查找分享'"
      :busy="retrying"
      @submit="retryCode"
    />
    <ShareInvalidPanel
      v-else-if="shareError"
      :error="shareError"
      :share-key="failedKey"
      @action="editShareCode"
    />
    <ShareAccessPanel
      v-else-if="!shareVerified && !shareInitializing"
      v-model:password-input="passwordInput"
      needs-password
      :submit-label="verifying ? '验证中…' : '查看文件'"
      :busy="verifying"
      @submit="verifyPassword"
    />

    <FileErrorState
      v-else-if="showFiles && listFailure && !listFailure.keepList"
      title="分享文件加载失败"
      :detail="listFailure.message"
      :actions="[{ label: '重试', variant: 'primary', handler: retryList }]"
    />
    <div
      v-else-if="showFiles"
      ref="fileIndexBodyRef"
      :class="[workspaceClass, fileIndexBodyClass]"
      :style="fileGutterStyle"
    >
      <ListLoadError
        v-if="listFailure"
        :message="listFailure.message"
        :has-data="true"
        @retry="retryList"
      />
      <FileListSummary />

      <TableFileView
        v-if="!galleryActive && zfileSettingCache.view.type === 'table'"
        :share-mode="true"
        :gutter="fileGutterPx"
        class="zf-file-view"
        data-file-view
      />
      <CardFileView
        v-if="!galleryActive && zfileSettingCache.view.type === 'card'"
        :share-mode="true"
        class="zf-file-view"
        data-file-view
      />
      <FileGallery v-if="galleryActive" :share-mode="true" class="zf-file-view" data-file-view />

      <BaseContextMenu mode="share" />

      <VideoPlayerDialog />

      <FilePreviewDialogs />

      <AudioPlayer />

      <BackTop v-show="globalConfigStore.zfileConfig.gallery.showBackTop" />

      <MobileActionBar v-if="toolbarEnabled" mode="share" />
      <SelectionStatsChip v-else />
    </div>
  </div>
</template>

<script setup lang="ts">
import { isPreviewPage } from '~/utils/preview-page'
import useFileLoading from '~/composables/file/useFileLoading'
const FilePreviewPage = defineAsyncComponent(
  () => import('~/components/file/preview/FilePreviewPage.vue')
)
const { loading } = useFileLoading()
import FileErrorState from '~/components/file/view/FileErrorState.vue'
import ListLoadError from '~/components/common/ListLoadError.vue'
import FilePreviewDialogs from '~/components/file/preview/FilePreviewDialogs.vue'
import useFilePageLayout from '~/composables/file/useFilePageLayout'
import usePreviewReturn from '~/composables/file/usePreviewReturn'
import { normalizeRouteValue } from '~/utils/route-value'
import TableFileView from '~/components/file/view/TableFileView.vue'
import CardFileView from '~/components/file/view/CardFileView.vue'
import FileListSummary from '~/components/file/FileListSummary.vue'
import useFileDataStore from '~/stores/file-data'
const FileGallery = defineAsyncComponent(() => import('~/components/file/preview/FileGallery.vue'))
import MobileActionBar from '~/components/file/MobileActionBar.vue'
import SelectionStatsChip from '~/components/file/SelectionStatsChip.vue'
import ShareHeroShell from '~/components/share/ShareHeroShell.vue'
import ShareInvalidPanel from '~/components/share/ShareInvalidPanel.vue'
import { normalizeShareKey } from '~/utils/share-key'
import ShareAccessPanel from '~/components/auth/ShareAccessPanel.vue'

import useFileInteractionConfig from '~/composables/file/useFileInteractionConfig'

const toast = useToast()
const { toolbarEnabled } = useFileInteractionConfig()
import useFileViewHotkeys from '~/composables/file/useFileViewHotkeys'
useFileViewHotkeys()

import useShareData from '~/composables/share/useShareData'
const {
  lastSuccessPath,
  listFailure,
  retryList,
  shareInitializing,
  shareVerified,
  sharePassword,
  initShare,
  verifySharePassword,
  loadShareFiles,
  shareError,
  clearShareRuntime,
} = useShareData()

import useStorageConfigStore from '~/stores/storage-config'
const storageConfigStore = useStorageConfigStore()

import useGlobalConfigStore from '~/stores/global-config'
const globalConfigStore = useGlobalConfigStore()

import useFileContextMenu from '~/composables/file/useFileContextMenu'
const { showFileMenu } = useFileContextMenu()
const fileIndexBodyRef = ref()
import useFileLongPressEvent from '~/composables/file/useFileLongPressEvent'
useFileLongPressEvent(fileIndexBodyRef)

import useSetting from '~/composables/header/useSetting'
const { zfileSettingCache } = useSetting()

const route = useRoute()
const previewPage = computed(() => isPreviewPage(route))
usePreviewReturn(
  fileIndexBodyRef,
  computed(() => !loading.value && !listFailure.value)
)
const router = useRouter()

const fileDataStore = useFileDataStore()
const galleryActive = computed(
  () => fileDataStore.imgMode && !!storageConfigStore.folderConfig?.permission?.preview
)

const OPENING_CARD_DELAY_MS = 200
const OPENING_CARD_MIN_VISIBLE_MS = 400
const openingCardVisible = ref(false)
const showFiles = computed(
  () => shareVerified.value && !openingCardVisible.value && !shareError.value
)
const { pageBodyClass, workspaceClass, fileIndexBodyClass, fileGutterStyle, fileGutterPx } =
  useFilePageLayout()
let openingCardShownAt = 0
let openingCardTimer: ReturnType<typeof setTimeout> | undefined

const clearOpeningCardTimer = () => {
  if (openingCardTimer) {
    clearTimeout(openingCardTimer)
    openingCardTimer = undefined
  }
}

watch(
  () => shareInitializing.value && !shareVerified.value && !shareError.value,
  (opening) => {
    clearOpeningCardTimer()
    if (opening) {
      openingCardTimer = setTimeout(() => {
        openingCardVisible.value = true
        openingCardShownAt = Date.now()
      }, OPENING_CARD_DELAY_MS)
      return
    }
    if (!openingCardVisible.value) {
      return
    }
    const remaining = OPENING_CARD_MIN_VISIBLE_MS - (Date.now() - openingCardShownAt)
    if (remaining <= 0) {
      openingCardVisible.value = false
      return
    }
    openingCardTimer = setTimeout(() => {
      openingCardVisible.value = false
    }, remaining)
  },
  { immediate: true }
)

const passwordInput = ref('')
const verifying = ref(false)

onBeforeMount(async () => {
  fileDataStore.imgMode = false
  if (route.query.pwd) passwordInput.value = String(route.query.pwd)
  await initShare()
})

const verifyPassword = async () => {
  if (!passwordInput.value.trim()) {
    toast.warning('请输入访问密码')
    return
  }

  verifying.value = true
  try {
    const verified = await verifySharePassword(passwordInput.value)
    if (verified) {
      sharePassword.value = passwordInput.value
      shareVerified.value = true
      if (!previewPage.value) {
        await router.replace({
          path: route.path,
          query: { ...(route.query || {}), pwd: passwordInput.value },
        })
      }
      await loadShareFiles(normalizeRouteValue(route.query.path) || '/')
    } else if (!shareError.value) {
      toast.error('密码错误，请重新输入')
    }
  } finally {
    verifying.value = false
  }
}

watch(
  [() => route.params.shareKey, () => normalizeRouteValue(route.query.path) || '/'],
  ([key, path], [previousKey]) => {
    if (key !== previousKey) {
      if (retrying.value) return
      retryInput.value = failedKey.value
      passwordInput.value = normalizeRouteValue(route.query.pwd)
      void initShare()
    } else if (shareVerified.value) {
      void loadShareFiles(path)
    }
  }
)

const editShareCode = () => router.push('/share')
const failedKey = computed(() => normalizeRouteValue(route.params.shareKey, ''))
const retryInput = ref(failedKey.value)
const retrying = ref(false)
const retryCode = async () => {
  const value = normalizeShareKey(retryInput.value)
  if (retrying.value) return
  retrying.value = true
  try {
    if (value !== failedKey.value || Object.keys(route.query).length) {
      const failure = await router.replace({ path: '/share/' + encodeURIComponent(value) })
      if (failure || failedKey.value !== value) return
    }
    retryInput.value = value
    passwordInput.value = ''
    await initShare()
  } finally {
    retrying.value = false
  }
}
onBeforeUnmount(() => {
  clearOpeningCardTimer()
  clearShareRuntime('share-page-unmount')
})
</script>

<style lang="scss" scoped>
@use '../../components/file/file-page-layout.scss';

.zf-file-index__body :deep(.zf-file-table--empty .el-scrollbar__view) {
  @apply h-full;
}
</style>

<route lang="yaml">
meta:
  layout: file
  guestScene: share
</route>
