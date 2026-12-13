<template>
  <div class="zf-file-index__body h-full" data-file-surface @contextmenu="showFileMenu">
    <template v-if="heroVisible">
      <ShareHeroShell>
        <div
          v-if="openingCardVisible"
          class="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 text-center"
          role="status"
          aria-live="polite"
        >
          <el-icon class="is-loading text-zp" :size="32" aria-hidden="true">
            <i-mdi-loading />
          </el-icon>
          <AuthHeading title="正在打开分享" />
        </div>

        <ShareAccessPanel
          v-else-if="shareError?.editCode"
          title="输入分享码"
          submit-text="查找分享"
          :loading="retrying"
          @submit="retryCode"
        >
          <div>
            <label for="retry-share-code" class="zf-field-label">分享码</label>
            <el-input
              id="retry-share-code"
              v-model="retryInput"
              size="large"
              :disabled="retrying"
              :aria-invalid="retryInput === failedKey"
              aria-describedby="retry-message"
            />
            <p id="retry-message" role="alert" class="mt-2 text-sm text-danger">
              <template v-if="retryInput === failedKey"
                >{{ shareError.title }}。{{ shareError.description }}</template
              >
            </p>
          </div>
        </ShareAccessPanel>
        <ShareInvalidPanel
          v-else-if="shareError"
          :error="shareError"
          :share-key="normalizeRouteValue(route.params.shareKey, '')"
          @action="editShareCode"
        />

        <ShareAccessPanel
          v-else
          title="访问受限"
          description="此分享受密码保护，请输入访问密码"
          :submit-text="verifying ? '验证中…' : '查看文件'"
          :loading="verifying"
          @submit="verifyPassword"
        >
          <SharePasswordField ref="passwordInputRef" v-model="passwordInput" />
        </ShareAccessPanel>
      </ShareHeroShell>
    </template>

    <div
      v-else-if="shareVerified"
      ref="fileIndexBodyRef"
      :class="
        'zf-file-index__table--' +
        (isMobile
          ? storageConfigStore.globalConfig?.mobileLayout
          : storageConfigStore.globalConfig?.layout)
      "
    >
      <FileListSummary />

      <TableFileView
        v-if="!galleryActive && zfileSettingCache.view.type === 'table'"
        :share-mode="true"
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

      <TextViewerDialog />

      <PdfViewerDialog />

      <VideoPlayerDialog />

      <OfficeViewerDialog />

      <KkFileViewerDialog />

      <ThreeDPreviewDialog />

      <ImagePreviewDialog />

      <AudioPlayer />

      <BackTop v-show="globalConfigStore.zfileConfig.gallery.showBackTop" />

      <MobileActionBar v-if="toolbarEnabled" mode="share" />
      <SelectionStatsChip v-else />
    </div>
  </div>
</template>

<script setup lang="ts">
import { isMobile } from '~/utils'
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
import AuthHeading from '~/components/auth/AuthHeading.vue'
import ShareAccessPanel from '~/components/auth/ShareAccessPanel.vue'
import SharePasswordField from '~/components/auth/SharePasswordField.vue'

import useFileInteractionConfig from '~/composables/file/useFileInteractionConfig'

const toast = useToast()
const { toolbarEnabled } = useFileInteractionConfig()
import useFileViewHotkeys from '~/composables/file/useFileViewHotkeys'
useFileViewHotkeys()

import useShareData from '~/composables/share/useShareData'
const {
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
const router = useRouter()

const fileDataStore = useFileDataStore()
const galleryActive = computed(
  () => fileDataStore.imgMode && !!storageConfigStore.folderConfig?.permission?.preview
)

const OPENING_CARD_DELAY_MS = 200
const OPENING_CARD_MIN_VISIBLE_MS = 400
const openingCardVisible = ref(false)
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

const heroVisible = computed(
  () =>
    openingCardVisible.value ||
    shareError.value ||
    (!shareVerified.value && !shareInitializing.value)
)

const passwordInput = ref('')
const passwordInputRef = ref<InstanceType<typeof SharePasswordField>>()
const verifying = ref(false)

onBeforeMount(async () => {
  fileDataStore.imgMode = false
  if (route.query.pwd) passwordInput.value = String(route.query.pwd)
  await initShare()

  nextTick(() => {
    if (!shareVerified.value && !shareError.value) {
      passwordInputRef.value?.focus()
    }
  })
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
      await router.replace({
        path: route.path,
        query: { ...(route.query || {}), pwd: passwordInput.value },
      })
      await loadShareFiles(normalizeRouteValue(route.query.path) || '/')
    } else if (!shareError.value) {
      toast.error('密码错误，请重新输入')
    }
  } finally {
    verifying.value = false
  }
}

watch(
  () => route.query.path,
  (newPath) => {
    if (shareVerified.value) {
      loadShareFiles(normalizeRouteValue(newPath) || '/')
    }
  }
)

const editShareCode = () => router.push('/share')
const failedKey = computed(() => normalizeRouteValue(route.params.shareKey, ''))
const retryInput = ref(failedKey.value)
const retrying = ref(false)
const retryCode = async () => {
  const value = retryInput.value.trim()
  if (!value) {
    toast.warning('请输入分享码')
    return
  }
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
.zf-file-index__body > div:has(.zf-file-table--empty),
.zf-file-index__body > div:has(.zf-file-table--only-back),
.zf-file-index__body > div:has(.zf-gallery__body--empty),
.zf-file-index__body > div:has(.zf-file-card) {
  @apply flex h-full min-h-0 flex-col;
}

.zf-file-index__body > div:has(.zf-file-table--empty) > .zf-file-view,
.zf-file-index__body > div:has(.zf-file-table--only-back) > .zf-file-view,
.zf-file-index__body > div:has(.zf-gallery__body--empty) > .zf-file-view,
.zf-file-index__body > div:has(.zf-file-card) > .zf-file-view {
  @apply min-h-0 flex-1;
}

.zf-file-index__body :deep(.zf-file-table--empty .el-scrollbar__view) {
  @apply h-full;
}

.zf-file-index__table--center {
  @apply mx-auto w-4/5;

  @media (width < 768px) {
    width: 87.5%;
    --zf-file-gutter: 0.5rem;
  }
}

.zf-file-index__table--card {
  @apply mx-auto w-11/12 max-w-7xl;

  &::after {
    content: '';
    @apply relative top-2 block h-2.5;
  }

  .zf-file-view {
    @apply my-5 rounded-zf-md bg-surface p-5 shadow-lg;
  }
}
</style>

<route lang="yaml">
meta:
  layout: file
  guestScene: share
</route>
