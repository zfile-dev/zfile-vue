<template>
  <FilePreviewPage
    v-if="previewPage"
    :from-search="fromPreviewSearch"
    :pending="refreshingSources || (!errorState && (loading || directoryConfigState === 'pending'))"
    :failure="previewFailure"
    :ready="directoryConfigState === 'ready'"
    @retry="retryPreview"
  />
  <div
    v-else
    :class="[pageBodyClass, { 'is-loading': initialLoading || skeletonLoading }]"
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
      :class="workspaceClass"
    >
      <div
        ref="fileIndexBodyRef"
        class="min-w-0"
        :class="fileIndexBodyClass"
        :style="fileViewTransitionStyle"
        :aria-busy="loading"
      >
        <AdminNoticeBanner
          v-if="configFailure"
          title="目录配置未加载，部分操作暂不可用"
          role="alert"
        >
          {{ configFailure.message }}
          <template #actions>
            <el-button size="small" @click="configFailure.retry()">重试</el-button>
          </template>
        </AdminNoticeBanner>
        <CardReadme display-mode="top" />

        <FileListSummary :aligned="tableView">
          <template #leading>
            <FileTreeTrigger
              v-if="tree?.ready && !tree.open"
              data-open-file-tree
              aria-controls="zfile-file-tree"
              :aria-expanded="tree.open"
              :aria-haspopup="tree.drawer ? 'dialog' : undefined"
              @click="tree.expand"
            />
            <DialogReadme />
            <span
              v-if="tableView"
              class="zf-file-index__summary-icon flex size-8 shrink-0 items-center justify-center text-regular"
              aria-hidden="true"
            >
              <i-lucide-folder v-if="currentStorageKey" class="size-4" />
              <i-lucide-hard-drive v-else class="size-4" />
            </span>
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
            v-if="tableView"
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

        <VideoPlayerDialog />

        <NewFileDialog />

        <FilePreviewDialogs />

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
import { isPreviewPage, previewErrors } from '~/utils/preview-page'
import useFileSearch from '~/composables/file/useFileSearch'
import usePreviewReturn from '~/composables/file/usePreviewReturn'
const FilePreviewPage = defineAsyncComponent(
  () => import('~/components/file/preview/FilePreviewPage.vue')
)
import AdminNoticeBanner from '~/components/admin/shared/AdminNoticeBanner.vue'
import FilePreviewDialogs from '~/components/file/preview/FilePreviewDialogs.vue'
import { normalizeAbsolutePath } from '~/utils'
import useFilePageLayout from '~/composables/file/useFilePageLayout'
import FileTreeWorkspace from '~/components/file/tree/FileTreeWorkspace.vue'
import FileTreeTrigger from '~/components/file/tree/FileTreeTrigger.vue'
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
const { loadFile, cancelDirectoryLoad, directoryConfigState, configFailure } = useFileData()
import useFilePwd from '~/composables/file/useFilePwd'
const { hasSavedPassword } = useFilePwd()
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
const { storageList, storageListLoaded, mountTree, findStorageByKey, loadStorageSourceList } =
  useHeaderStorageList()

import useFileUpload from '~/composables/file/upload/useFileUpload'
import { getExtension } from '~/extensions/registry'
const { onUploadBatchFinished } = useFileUpload()

import useSetting from '~/composables/header/useSetting'
const { zfileSettingCache } = useSetting()
const tableView = computed(
  () => !fileDataStore.imgMode && zfileSettingCache.value.view.type === 'table'
)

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

const {
  activeLayout,
  fileGutterPx,
  fileGutterStyle,
  layoutLaneClass,
  pageBodyClass,
  workspaceClass,
  fileIndexBodyClass,
} = useFilePageLayout(hasNaturalFlowContent)

const announcementLaneClass = computed(() => [
  'zf-file-index__announcement',
  'zf-file-index__announcement--' + activeLayout.value,
  layoutLaneClass.value,
])

import TableFileView from '~/components/file/view/TableFileView.vue'
import CardFileView from '~/components/file/view/CardFileView.vue'
import { loadUserRootPathReq } from '~/api/home/home'
const MobileActionBar = defineAsyncComponent(() => import('~/components/file/MobileActionBar.vue'))

import useFileShare from '~/composables/file/useFileShare'
const { setCreateShareDialogRef } = useFileShare()
const createShareDialogRef = ref()
watch(createShareDialogRef, () => setCreateShareDialogRef(createShareDialogRef))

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

let refreshAfterPreview = false
let disposeUploadBatchFinishedListener: (() => void) | undefined

onBeforeMount(() => {
  if (!currentStorageKey.value && storageListLoaded.value) {
    const waitingForFirstStorage =
      storageList.value.length > 0 &&
      !mountTree.value.enabled &&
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
  loading.value = true
  void loadInitialDirectory()
})

onMounted(() => {
  nextTick(() => requestAnimationFrame(removeBootShell))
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
          // 后台上传完成时不能卸载仍在编辑的文件或打断播放。
          if (previewPage.value) refreshAfterPreview = true
          else loadFile()
        }
      })
  })
})

onBeforeUnmount(() => {
  rootRequest?.abort()
  cancelDirectoryLoad()
  setCreateShareDialogRef(null)
  disposeUploadBatchFinishedListener?.()
})

const route = useRoute()
const previewPage = computed(() => isPreviewPage(route))
const previewFailure = computed(() => {
  const mode = errorState.value?.mode ?? configFailure.value?.mode
  return mode && previewErrors[mode]
})
const refreshingSources = ref(false)
const retryPreview = async () => {
  if (refreshingSources.value) return
  // 存储源未获授权时 loadFile 会跳过请求，需要先刷新可用存储源列表。
  if (storageListLoaded.value && !findStorageByKey(currentStorageKey.value)) {
    const path = route.fullPath
    refreshingSources.value = true
    try {
      await loadStorageSourceList()
    } finally {
      refreshingSources.value = false
    }
    if (route.fullPath !== path) return
  }
  loadFile()
}
const search = useFileSearch()
const { showSearchResult, suspendSearch } = search
const fromPreviewSearch = usePreviewReturn(
  fileIndexBodyRef,
  computed(
    () => !fileListPending.value && !errorState.value && directoryConfigState.value === 'ready'
  ),
  search
)
let rootRequest: AbortController | undefined
let resolvedSource: string | undefined

const loadInitialDirectory = async () => {
  rootRequest?.abort()
  const key = currentStorageKey.value
  if (key !== resolvedSource) {
    resolvedSource = undefined
    storageConfigStore.updateUserRootPath('')
    // 只有匹配已保存的目录密码依赖授权根，普通浏览可直接复用目录配置返回的 rootPath。
    if (key && hasSavedPassword(key)) {
      const controller = new AbortController()
      rootRequest = controller
      try {
        const result = await loadUserRootPathReq(key, controller.signal)
        if (controller.signal.aborted) return
        storageConfigStore.updateUserRootPath(result.data)
      } catch {
        if (controller.signal.aborted) return
        // 没有可靠的授权根时不套用其他目录的已存密码。
        loadFile({ init: true, password: '' })
        return
      }
    }
    resolvedSource = key
  }
  loadFile({ init: true })
}

watch([currentStorageKey, currentPath, previewPage], ([key, path, preview], [oldKey, oldPath]) => {
  const fromSearch = preview && showSearchResult.value
  if (fromSearch) suspendSearch()
  if (key !== oldKey || path !== oldPath) void loadInitialDirectory()
  else if (fromSearch || (!preview && refreshAfterPreview)) loadFile()
  refreshAfterPreview = false
})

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
</script>

<style lang="scss" scoped>
@use '../components/file/file-page-layout.scss';

:deep(.file-readme-dialog-wrapper) + .zf-file-index__summary-icon {
  display: none;
}

.zf-file-index__content--natural-flow {
  @apply min-h-0;

  :deep(#ListTable) {
    height: auto;
  }
}

// 加载期间锁高，避免占位或骨架撑出 el-main。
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
