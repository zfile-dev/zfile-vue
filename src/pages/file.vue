<template>
  <div
    :class="pageBodyClass"
    :style="fileGutterStyle"
    data-file-surface
    @contextmenu="showFileMenu"
  >
    <div v-if="announcementVisible" :class="announcementLaneClass">
      <SiteAnnouncement
        :text="announcementText"
        :bleed="activeLayout === 'full'"
        @close="dismissAnnouncement"
      />
    </div>
    <component
      :is="storageConfigStore.globalConfig.fileTreeEnabled !== false ? FileTreeWorkspace : 'div'"
      v-slot="tree"
      class="zf-file-index__workspace"
      :class="[
        layoutLaneClass,
        'zf-file-index__table--' + activeLayout,
        { 'h-full': !hasNaturalFlowContent },
      ]"
    >
      <div
        ref="fileIndexBodyRef"
        class="min-w-0"
        :class="fileIndexBodyClass"
        :style="fileViewTransitionStyle"
        :aria-busy="loading"
      >
        <CardReadme display-mode="top" />

        <FileListSummary>
          <template #leading>
            <button
              v-if="tree?.ready && !tree.open"
              type="button"
              data-open-file-tree
              class="zf-file-index__tree-trigger"
              aria-label="展开目录树"
              aria-controls="zfile-file-tree"
              :aria-expanded="tree.open"
              :aria-haspopup="isMobile ? 'dialog' : undefined"
              @click="tree.expand"
            >
              <PanelOpen aria-hidden="true" />目录
            </button>
            <DialogReadme />
          </template>
        </FileListSummary>
        <div
          class="zf-file-index__progress"
          :class="{ 'is-active': refreshProgress }"
          aria-hidden="true"
          data-file-refresh-progress
        ></div>

        <Transition name="zf-view-fade" @before-leave="markViewLeaving">
          <TableFileView
            v-if="!fileDataStore.imgMode && zfileSettingCache.view.type === 'table'"
            class="zf-file-view"
            data-file-view
            :gutter="fileGutterPx"
          />
        </Transition>

        <Transition name="zf-view-fade" @before-leave="markViewLeaving">
          <CardFileView
            v-if="!fileDataStore.imgMode && zfileSettingCache.view.type === 'card'"
            class="zf-file-view"
            data-file-view
          />
        </Transition>

        <FileGallery v-if="fileDataStore.imgMode" class="zf-file-view" data-file-view />

        <BaseContextMenu mode="normal" />

        <TextViewerDialog />

        <PdfViewerDialog />

        <VideoPlayerDialog />

        <NewFileDialog />

        <OfficeViewerDialog />

        <KkFileViewerDialog />

        <ThreeDPreviewDialog />

        <ImagePreviewDialog />

        <GenerateLinkDialog />

        <CreateShareDialog ref="createShareDialogRef" />

        <ZUpload />

        <UploadFloatingWidget />

        <AudioPlayer />

        <BackTop v-show="globalConfigStore.zfileConfig.gallery.showBackTop" />

        <CardReadme display-mode="bottom" />

        <BatchOperatorResult />

        <MobileActionBar v-if="toolbarEnabled" />
      </div>
    </component>
  </div>
</template>

<script setup lang="ts">
import { isMobile, normalizeAbsolutePath } from '~/utils'
import FileTreeWorkspace from '~/components/file/tree/FileTreeWorkspace.vue'
import PanelOpen from '~icons/lucide/panel-left-open'
import FileListSummary from '~/components/file/FileListSummary.vue'
const markViewLeaving = (el: Element) => el.setAttribute('data-file-view-leaving', '')

const CardReadme = defineAsyncComponent(() => import('~/components/file/readme/CardReadme.vue'))
const DialogReadme = defineAsyncComponent(() => import('~/components/file/readme/DialogReadme.vue'))
import BatchOperatorResult from '~/components/file/BatchOperatorResult.vue'
import CreateShareDialog from '~/components/file/CreateShareDialog.vue'
import GenerateLinkDialog from '~/components/file/generate-link/GenerateLinkDialog.vue'
import SiteAnnouncement from '~/components/file/SiteAnnouncement.vue'
import useSiteAnnouncement from '~/composables/file/useSiteAnnouncement'
const FileGallery = defineAsyncComponent(() => import('~/components/file/preview/FileGallery.vue'))

import useFileDataStore from '~/stores/file-data'
const fileDataStore = useFileDataStore()

import useStorageConfigStore from '~/stores/storage-config'
const storageConfigStore = useStorageConfigStore()

import useGlobalConfigStore from '~/stores/global-config'
const globalConfigStore = useGlobalConfigStore()

import useFileContextMenu from '~/composables/file/useFileContextMenu'
const { showFileMenu } = useFileContextMenu()
const fileIndexBodyRef = ref()

import useFileLongPressEvent from '~/composables/file/useFileLongPressEvent'
useFileLongPressEvent(fileIndexBodyRef)

import useFileData from '~/composables/file/useFileData'
const { loadFile } = useFileData()
import useFileLoading from '~/composables/file/useFileLoading'
const {
  loading,
  firstLoading,
  initialLoading,
  skeletonLoading,
  refreshProgress,
  committedLocationKey,
} = useFileLoading()
const fileListPending = computed(() => loading.value || skeletonLoading.value)
import { predictGalleryMode } from '~/composables/file/useGalleryViewMode'
import { removeBootShell, saveBootShellSnapshot } from '~/utils/boot-shell'
import useFileViewError from '~/composables/file/useFileViewError'
const { errorState } = useFileViewError()

import useFileLocate from '~/composables/file/useFileLocate'
const { readLocateFromQuery, tryLocate, locateName } = useFileLocate()
readLocateFromQuery()
import useRouterData from '~/composables/useRouterData'
const { storageKey: currentStorageKey, currentPath } = useRouterData()
import useHeaderStorageList from '~/composables/header/useHeaderStorageList'
import { shouldShowStorageRoot } from '~/utils/root-view'
const { storageList, storageListLoaded } = useHeaderStorageList()

import useFileUpload from '~/composables/file/upload/useFileUpload'
import { getExtension } from '~/extensions/registry'
const { onUploadBatchFinished } = useFileUpload()

import useSetting from '~/composables/header/useSetting'
const { zfileSettingCache } = useSetting()

import useFileInteractionConfig from '~/composables/file/useFileInteractionConfig'
const { toolbarEnabled } = useFileInteractionConfig()
import useFileViewHotkeys from '~/composables/file/useFileViewHotkeys'
useFileViewHotkeys()

const fileViewTransitionStyle = computed(() => {
  let duration = Number(globalConfigStore.zfileConfig?.animation?.fileList?.durationMs)
  if (Number.isNaN(duration) || duration <= 0) {
    duration = 140
  }
  duration = Math.min(Math.max(duration, 80), 300)
  return {
    '--zfile-view-transition-duration': `${duration}ms`,
  }
})

const {
  text: announcementText,
  visible: announcementVisible,
  dismiss: dismissAnnouncement,
} = useSiteAnnouncement()

const hasInlineReadme = computed(() => {
  const readmeDisplayMode = storageConfigStore.folderConfig.readmeDisplayMode

  return Boolean(
    currentStorageKey.value &&
    (readmeDisplayMode === 'top' || readmeDisplayMode === 'bottom') &&
    storageConfigStore.folderConfig.readmeText
  )
})

const hasNaturalFlowContent = computed(() => {
  return announcementVisible.value || hasInlineReadme.value
})

const activeLayout = computed(() =>
  isMobile.value
    ? storageConfigStore.globalConfig?.mobileLayout
    : storageConfigStore.globalConfig?.layout
)

const FILE_GUTTER_PX: Record<string, { desktop: number; mobile: number }> = {
  full: { desktop: 24, mobile: 12 },
  center: { desktop: 20, mobile: 8 },
  card: { desktop: 20, mobile: 12 },
}

const fileGutterPx = computed(() => {
  const gutter = FILE_GUTTER_PX[activeLayout.value] ?? FILE_GUTTER_PX.full
  return isMobile.value ? gutter.mobile : gutter.desktop
})

const fileGutterStyle = computed(() => ({
  '--zf-file-gutter': `${fileGutterPx.value}px`,
}))

const layoutLaneClass = computed(() => [
  'zf-file-index__lane--' + activeLayout.value,
  { 'zf-file-index__lane--mobile': isMobile.value },
])

const announcementLaneClass = computed(() => [
  'zf-file-index__announcement',
  'zf-file-index__announcement--' + activeLayout.value,
  layoutLaneClass.value,
])

const fileIndexBodyClass = computed(() => ({
  'zf-file-index__content--fill-height': !hasNaturalFlowContent.value,
  'zf-file-index__content--natural-flow': hasNaturalFlowContent.value,
}))

const pageBodyClass = computed(() => {
  // flow-root 防止子元素的 margin 折叠，确保空白区域仍能响应右键。
  return [
    'zf-file-index__body',
    'min-h-full',
    'flow-root',
    {
      'h-full': !hasNaturalFlowContent.value,
      'is-loading': initialLoading.value || skeletonLoading.value,
      'zf-file-index__body--card': activeLayout.value === 'card',
    },
  ]
})

import TableFileView from '~/components/file/view/TableFileView.vue'
import CardFileView from '~/components/file/view/CardFileView.vue'
import { loadUserRootPathReq } from '~/api/home/home'
const MobileActionBar = defineAsyncComponent(() => import('~/components/file/MobileActionBar.vue'))
import ImagePreviewDialog from '~/components/file/preview/ImagePreviewDialog.vue'

import useFileShare from '~/composables/file/useFileShare'
const { setCreateShareDialogRef } = useFileShare()
const createShareDialogRef = ref()

const isPathSelfOrDescendant = (
  base: string | null | undefined,
  target: string | null | undefined
) => {
  if (!base || !target) {
    return false
  }
  const normalizedBase = normalizeAbsolutePath(base)
  const normalizedTarget = normalizeAbsolutePath(target)
  if (normalizedTarget === normalizedBase) {
    return true
  }
  const prefix = normalizedBase === '/' ? '/' : normalizedBase + '/'
  return normalizedTarget.startsWith(prefix)
}

let disposeUploadBatchFinishedListener: (() => void) | undefined

onBeforeMount(() => {
  if (!currentStorageKey.value && storageListLoaded.value) {
    const waitingForFirstStorage =
      storageList.value.length > 0 &&
      !shouldShowStorageRoot(storageConfigStore.globalConfig.rootViewMode, storageList.value.length)
    loading.value = waitingForFirstStorage
    return
  }

  if (
    !firstLoading.value &&
    !fileDataStore.imgMode &&
    predictGalleryMode(currentStorageKey.value, currentPath.value)
  ) {
    fileDataStore.imgMode = true
  }
  // 同步预设 loading=true，避开 loadUserRootPath 微任务窗口里首帧占位渲染撑高
  loading.value = true
  // userRootPath 失败也继续 loadFile，统一走列表的错误占位渲染。
  loadUserRootPath().finally(() => {
    loadFile({ init: true })
  })
})

onMounted(() => {
  nextTick(() => requestAnimationFrame(removeBootShell))
  setCreateShareDialogRef(createShareDialogRef)
  disposeUploadBatchFinishedListener = onUploadBatchFinished((payload) => {
    const targets = payload?.successTargets ?? []
    const beforeReload = getExtension('fileUploadFinished')?.(targets) ?? Promise.resolve()
    void beforeReload
      .catch(() => undefined)
      .then(() => {
        if (!currentStorageKey.value || !currentPath.value) {
          return
        }

        // 上传子目录也可能在当前目录创建新的文件夹。
        const shouldRefreshCurrentDir = targets.some((target) => {
          return (
            target?.storageKey === currentStorageKey.value &&
            isPathSelfOrDescendant(currentPath.value, target?.path)
          )
        })

        if (shouldRefreshCurrentDir) {
          loadFile()
        }
      })
  })
})

onBeforeUnmount(() => {
  disposeUploadBatchFinishedListener?.()
})

let route = useRoute()
watch(
  () => [route.params.storageKey, route.params.fullpath],
  ([storageKey], [oldStorageKey]) => {
    if (storageKey && storageKey !== oldStorageKey) {
      loadUserRootPath().finally(() => {
        loadFile({ init: true })
      })
      return
    }
    loadFile({ init: true })
  }
)

watch(
  () => [route.query.locate, route.query.locateType],
  () => {
    readLocateFromQuery()
    if (!fileListPending.value && locateName.value) {
      nextTick(() => tryLocate())
    }
  }
)

const resetFileViewScroll = () => {
  const body = fileIndexBodyRef.value as HTMLElement | undefined
  if (!body) {
    return
  }
  const scrollers = [
    body.closest('.el-main'),
    ...Array.from(
      body.querySelectorAll('.el-table__body-wrapper .el-scrollbar__wrap, .zf-gallery-grid__body')
    ),
  ]
  scrollers.forEach((element) => {
    if (element instanceof HTMLElement && element.scrollTop > 0) {
      element.scrollTop = 0
    }
  })
}

watch(committedLocationKey, (key, oldKey) => {
  if (oldKey && key !== oldKey) {
    nextTick(resetFileViewScroll)
  }
})

const { width: fileBodyWidth } = useElementSize(fileIndexBodyRef)
watchDebounced(
  [loading, fileBodyWidth],
  ([isLoading, width]) => {
    if (isLoading || !width || !currentStorageKey.value || errorState.value) return
    if (fileIndexBodyRef.value?.closest('.el-main')?.scrollTop > 0) return
    saveBootShellSnapshot({
      storageKeys: storageList.value.map((item) => item.key),
      layout: activeLayout.value,
      tableSize: storageConfigStore.globalConfig?.tableSize || 'default',
    })
  },
  { debounce: 200, flush: 'post' }
)

watch(fileListPending, (val, oldVal) => {
  if (oldVal && !val && locateName.value) {
    nextTick(() => tryLocate())
  }
})

const loadUserRootPath = () => {
  return new Promise<void>((resolve, reject) => {
    if (!route.params.storageKey) {
      resolve()
      return
    }
    loadUserRootPathReq(String(route.params.storageKey))
      .then((res) => {
        storageConfigStore.updateUserRootPath(res.data)
        resolve()
      })
      .catch((err) => {
        reject(err)
      })
  })
}
</script>

<style lang="scss" scoped>
.zf-file-index__tree-trigger {
  @apply inline-flex shrink-0 items-center gap-1 rounded-zf-md border border-border-light px-2 py-1 text-xs text-regular hover:bg-zf-hover;
  svg {
    width: 15px;
    height: 15px;
  }
}
.zf-file-index__content--fill-height {
  @apply flex h-full min-h-0 flex-col;
}

.zf-file-index__workspace:has(.zf-file-card),
.zf-file-index__content--fill-height:has(.zf-file-card) {
  @apply h-auto min-h-full;
}

.zf-file-index__content--fill-height > .zf-file-view {
  @apply min-h-0 flex-1;
}

.zf-file-index__body--card {
  @apply bg-page py-4 md:py-6;
}

.zf-file-index__content--natural-flow {
  @apply min-h-0;

  :deep(#ListTable) {
    height: auto;
  }
}

// 加载期间锁高避免占位/骨架撑出 el-main；列模板里 v-show 的骨架元素永久存在，用 :has(.el-skeleton) 判断会锁死 body
.zf-file-index__body.is-loading {
  @apply max-h-full overflow-hidden;
}

.zf-file-index__progress {
  @apply pointer-events-none relative z-10 h-0 overflow-visible opacity-0 transition-opacity duration-150;

  &::after {
    @apply zf-progress-indeterminate bottom-auto h-0.5 rounded-full;
    content: '';
  }

  &.is-active {
    @apply opacity-100;
  }

  &:not(.is-active)::after {
    animation-play-state: paused;
  }
}

.zf-view-fade-enter-active,
.zf-view-fade-leave-active {
  transition:
    opacity var(--zfile-view-transition-duration, 140ms) ease-out,
    transform var(--zfile-view-transition-duration, 140ms) ease-out;
}

.zf-view-fade-enter-from,
.zf-view-fade-leave-to {
  opacity: 0;
  transform: translateY(4px);
}

.zf-file-index__announcement {
  @apply pt-3;
  padding-inline: var(--zf-file-gutter);
}

.zf-file-index__announcement--full {
  @apply px-0 pt-0;
}

.zf-file-index__announcement--card {
  @apply pb-3 pt-0;
  padding-inline: 0;
}

.zf-file-index__lane--center {
  @apply mx-auto w-4/5 max-w-6xl;
}

.zf-file-index__lane--card {
  @apply mx-auto w-11/12 max-w-7xl;
}

.zf-file-index__lane--center.zf-file-index__lane--mobile {
  width: 87.5%;
}

.zf-file-index__table--card {
  @apply rounded-zf-lg border border-border-light bg-surface shadow-sm;
}

@media (max-width: 768px), (prefers-reduced-motion: reduce) {
  .zf-view-fade-enter-active,
  .zf-view-fade-leave-active {
    transition: opacity 100ms ease-out;
  }

  .zf-view-fade-enter-from,
  .zf-view-fade-leave-to {
    transform: none;
  }
}
</style>

<route lang="yaml">
meta:
  layout: file
</route>
