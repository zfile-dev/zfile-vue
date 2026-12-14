<template>
  <div class="zf-upload-dialog__file-body">
    <ZDialog
      v-if="visible"
      v-model="visible"
      show-full-btn
      :before-close="handleMinimize"
      layout="flush"
      :dialog-class="uploadDialogClass"
      :destroy-on-close="true"
      :show-footer="false"
      :show-minimize-btn="true"
      :allow-file-upload="true"
      title="上传"
      top="5vh"
      @minimize="handleMinimize"
    >
      <template #default="{ fullscreen }">
        <div class="zf-upload-dialog__dest">
          <span class="shrink-0">{{ hasOtherTargetDirs ? '新文件上传到' : '上传到' }}</span>
          <span class="zf-upload-dialog__path" :title="uploadTargetText">
            <template v-if="targetPathParts.parents">{{ targetPathParts.parents }} / </template>
            <b>{{ targetPathParts.last }}</b>
          </span>
          <span v-if="hasOtherTargetDirs" class="shrink-0">
            · 队列含 {{ targetDirs.length }} 个目录
          </span>
          <span class="flex-1" />
          <span v-if="ignoredFiles.length" class="zf-upload-dialog__ignored">
            <i-heroicons-exclamation-circle class="h-3.5 w-3.5" />
            <span>已按规则忽略 {{ ignoredFiles.length }} 个文件</span>
            <span>·</span>
            <button type="button" class="zf-btn-action" @click="ignoredOpen = !ignoredOpen">
              {{ ignoredOpen ? '收起' : '查看' }}
            </button>
          </span>
        </div>

        <div v-if="ignoredOpen && ignoredFiles.length" class="zf-upload-dialog__ignored-list">
          <div v-for="(item, idx) in ignoredFiles" :key="idx">
            <span class="min-w-0 truncate font-mono" :title="formatPathForDisplay(item.path)">{{
              formatPathForDisplay(item.path)
            }}</span>
            <code>{{ item.rule }}</code>
          </div>
        </div>

        <div v-if="showUploadPreferenceTip" class="zf-upload-dialog__tip" role="note">
          <i-heroicons-light-bulb class="h-4 w-4 shrink-0 text-warning" />
          <span class="min-w-0 flex-1">{{ uploadPreferenceTipText }}</span>
          <button
            type="button"
            class="zf-btn-action zf-upload-dialog__link"
            @click="toggleDropPastePreference"
          >
            {{ uploadPreferenceTipAction }}
          </button>
          <button
            type="button"
            class="zf-icon-btn h-6 w-6 rounded-zf-sm hover:bg-surface"
            aria-label="不再提示"
            title="不再提示"
            @click="dismissUploadPreferenceTip"
          >
            <i-heroicons-x-mark class="h-3.5 w-3.5" />
          </button>
        </div>

        <template v-if="hasUploadContent">
          <UploadOverview
            :can-upload-file="canUploadFile"
            :can-upload-folder="canUploadFolder"
            :folder-picker-supported="folderPickerSupported"
            @close="finishUpload"
            @jump-attention="jumpToAttention"
            @pick-file="openFilePicker"
            @pick-folder="openFolderPicker"
          />
          <UploadTaskList
            v-if="hasUploadTasks"
            ref="taskListRef"
            :drop-active="showDialogDropTarget"
            :drag-count="dragItemCount"
            :target-name="targetPathParts.last"
          />
        </template>

        <div v-else class="zf-upload-dialog__empty">
          <UploadEmptyZone
            :drop-active="showDialogDropTarget"
            :drag-count="dragItemCount"
            :target-name="targetPathParts.last"
            :can-upload-file="canUploadFile"
            :can-upload-folder="canUploadFolder"
            :folder-picker-supported="folderPickerSupported"
            :fill="fullscreen"
            @pick-file="openFilePicker"
            @pick-folder="openFolderPicker"
          />
        </div>

        <input
          ref="fileInputRef"
          class="hidden"
          type="file"
          multiple
          @click.stop
          @change="handleFileInputChange"
        />
        <input
          ref="folderInputRef"
          class="hidden"
          type="file"
          webkitdirectory
          directory
          multiple
          @click.stop
          @change="handleFolderInputChange"
        />
      </template>
    </ZDialog>

    <ZDropUploadLayer
      :visible="dropState || dropDenied"
      :denied="dropDenied"
      :dialog-visible="visible"
      :target-path="uploadTargetText"
      :count="dragItemCount"
      :hint="dropSupportText"
    />

    <ConflictDialog
      :visible="conflictDialogVisible"
      :conflicts="conflictList"
      :available-actions="uploadConflictActions"
      :cancel-text="conflictSource === 'late' ? '稍后处理' : '取消上传'"
      :inline-rename-validation="true"
      @confirm="handleConflictConfirm"
      @cancel="handleConflictCancel"
    />
  </div>
</template>

<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ConflictDialog from '~/components/file/upload/ConflictDialog.vue'
import UploadEmptyZone from '~/components/file/upload/UploadEmptyZone.vue'
import UploadOverview from '~/components/file/upload/UploadOverview.vue'
import UploadTaskList from '~/components/file/upload/UploadTaskList.vue'
import ZDropUploadLayer from '~/components/file/ZDropUploadLayer.vue'
import type { UploadEntry } from '~/composables/file/upload/dataTransferParser'
import {
  collectEntriesFromDirectoryHandle,
  isDirectoryPickerSupported,
  requestDirectoryHandle,
} from '~/composables/file/upload/directoryPickerParser'
import useDropPasteUpload from '~/composables/file/upload/useDropPasteUpload'
import useFileUpload from '~/composables/file/upload/useFileUpload'
import useUploadPresentation from '~/composables/file/upload/useUploadPresentation'
import useRouterData from '~/composables/useRouterData'
import useStorageConfigStore from '~/stores/storage-config'
import { formatPathForDisplay, getPathBaseName } from '~/utils'

const toast = useToast()

const storageConfigStore = useStorageConfigStore()
const uploadConflictActions = computed<('overwrite' | 'rename' | 'skip')[]>(() =>
  storageConfigStore.permission.uploadOverwrite
    ? ['overwrite', 'rename', 'skip']
    : ['rename', 'skip']
)

const isFolderPickerSupported = () => {
  if (typeof document === 'undefined') {
    return false
  }
  return isDirectoryPickerSupported() || 'webkitdirectory' in document.createElement('input')
}

const { currentPath } = useRouterData()
const {
  visible,
  minimized,
  uploadMode,
  dialogTriggerSource,
  dropPastePreference,
  hasActiveTasks,
  ignoredFiles,
  resetIgnoredCount,
  enableDropPasteWidgetMode,
  enableDropPasteDialogMode,
  minimizeUpload,
  consumeMinimizeFlag,
  resetDialogTriggerSource,
  handleUploadFileList,
  clearALlFinishedUploadFile,
  uploadProgressInfoSorted,
  uploadPreparing,
  beginUploadPreparing,
  endUploadPreparing,
  conflictDialogVisible,
  conflictList,
  conflictSource,
  handleConflictConfirm,
  handleConflictCancel,
} = useFileUpload()
const { targetDirs, hasOtherTargetDirs } = useUploadPresentation()

const fileInputRef = ref<HTMLInputElement | null>(null)
const folderInputRef = ref<HTMLInputElement | null>(null)
const taskListRef = ref<InstanceType<typeof UploadTaskList> | null>(null)
const ignoredOpen = ref(false)

const canUploadFile = computed(() => !!storageConfigStore.permission.upload)
const canUploadFolder = computed(() => !!storageConfigStore.permission.uploadFolder)
const folderPickerSupported = computed(() => isFolderPickerSupported())
const hasUploadTasks = computed(() => uploadProgressInfoSorted.value.length > 0)
const hasUploadContent = computed(() => hasUploadTasks.value || !!uploadPreparing.value)

const uploadTargetText = computed(() => formatPathForDisplay(currentPath.value))

const targetPathParts = computed(() => {
  const segments = (currentPath.value || '/').split('/').filter(Boolean)
  return { parents: segments.slice(0, -1).join(' / '), last: getPathBaseName(currentPath.value) }
})

const dropSupportText = computed(() => {
  if (canUploadFile.value && canUploadFolder.value) {
    return '支持拖入文件与文件夹'
  }
  if (canUploadFolder.value) {
    return '支持拖入文件夹'
  }
  return '支持拖入文件'
})

const showEnableAutoMinimizeTip = computed(() => {
  if (!visible.value || !hasUploadContent.value) {
    return false
  }
  const fromDropPaste =
    dialogTriggerSource.value === 'drop' || dialogTriggerSource.value === 'paste'
  return fromDropPaste && dropPastePreference.value === 'dialog'
})

const showRestoreDialogTip = computed(() => {
  return visible.value && hasUploadContent.value && dropPastePreference.value === 'widget'
})

const uploadPreferenceTipDismissed = ref(false)

const showUploadPreferenceTip = computed(() => {
  if (uploadPreferenceTipDismissed.value) {
    return false
  }
  return showEnableAutoMinimizeTip.value || showRestoreDialogTip.value
})

const uploadPreferenceTipText = computed(() => {
  if (showEnableAutoMinimizeTip.value) {
    return '拖入或粘贴上传可缩为浮窗，上传时可继续浏览文件'
  }
  return '拖入或粘贴上传时，默认缩为浮窗，可继续浏览文件'
})

const uploadPreferenceTipAction = computed(() => {
  return showEnableAutoMinimizeTip.value ? '以后默认最小化' : '恢复弹窗显示'
})

const toggleDropPastePreference = () => {
  if (dropPastePreference.value === 'dialog') {
    enableDropPasteWidgetMode()
    return
  }
  enableDropPasteDialogMode()
}

const dismissUploadPreferenceTip = () => {
  uploadPreferenceTipDismissed.value = true
}

watch(visible, (next) => {
  if (!next) {
    uploadPreferenceTipDismissed.value = false
    ignoredOpen.value = false
  }
})

const openFilePicker = () => {
  if (!canUploadFile.value) {
    toast.warning('当前目录不允许上传文件')
    return
  }
  if (!fileInputRef.value) {
    toast.warning('选择文件失败，请刷新页面重试')
    return
  }
  fileInputRef.value.click()
}

const pickFolderByDirectoryHandle = async () => {
  let handle: FileSystemDirectoryHandle | null
  try {
    handle = await requestDirectoryHandle()
  } catch (error) {
    console.error('[upload][folder-picker] 打开文件夹选择器失败', error)
    toast.error('选择文件夹失败，请刷新页面重试')
    return
  }
  if (!handle) {
    return
  }

  beginUploadPreparing('folder-picker')
  let entries: UploadEntry[]
  try {
    entries = await collectEntriesFromDirectoryHandle(handle)
  } catch (error) {
    endUploadPreparing()
    console.error('[upload][folder-picker] 读取文件夹失败', error)
    toast.error('读取文件夹失败，请检查文件夹访问权限后重试')
    return
  }
  handleSelectedFiles(entries, 'folder-picker')
}

const openFolderPicker = () => {
  if (isDirectoryPickerSupported()) {
    void pickFolderByDirectoryHandle()
    return
  }
  if (!folderPickerSupported.value) {
    toast.warning('当前浏览器不支持选择文件夹上传')
    return
  }
  if (!folderInputRef.value) {
    toast.warning('选择文件夹失败，请刷新页面重试')
    return
  }
  folderInputRef.value.click()
}

const handleSelectedFiles = (files: UploadEntry[], source: 'file-picker' | 'folder-picker') => {
  if (files.length === 0) {
    return
  }

  console.info(`[upload][${source}] 选择上传内容`, {
    count: files.length,
    uploadBasePath: currentPath.value,
  })

  handleUploadFileList(files, { source })
}

const handleFileInputChange = (event: Event) => {
  const target = event.target as HTMLInputElement | null
  const files = Array.from(target?.files || [])
  if (target) {
    target.value = ''
  }
  handleSelectedFiles(files, 'file-picker')
}

const handleFolderInputChange = (event: Event) => {
  const target = event.target as HTMLInputElement | null
  const files = Array.from(target?.files || [])
  if (target) {
    target.value = ''
  }
  handleSelectedFiles(files, 'folder-picker')
}

const { dropState, dropDenied, dragItemCount, init, dispose } = useDropPasteUpload({
  enableDrop: true,
  enablePaste: true,
  onCollectStart: (source) => beginUploadPreparing(source),
  onCollectFail: () => endUploadPreparing(),
  onFiles: (files, ctx) => handleUploadFileList(files, ctx),
})

const showDialogDropTarget = computed(() => visible.value && dropState.value)
const uploadDialogClass = computed(() => {
  return [
    'zf-upload-dialog__dialog',
    hasUploadTasks.value ? 'zf-upload-dialog__dialog--tasks zf-dialog-fill' : '',
    showDialogDropTarget.value ? 'zf-upload-dialog__dialog--drop-active' : '',
  ]
    .filter(Boolean)
    .join(' ')
})

const jumpToAttention = () => {
  taskListRef.value?.scrollToTop()
}

const closeDialog = () => {
  clearALlFinishedUploadFile()
  resetIgnoredCount()
  resetDialogTriggerSource()
}

const handleMinimize = () => {
  minimizeUpload()
}

const finishUpload = () => {
  visible.value = false
}

onMounted(() => {
  init()
})

onBeforeUnmount(() => {
  dispose()
})

watch(
  () => visible.value,
  (value, oldValue) => {
    if (value !== false || oldValue !== true) {
      return
    }

    uploadMode.value = ''

    if (consumeMinimizeFlag()) {
      return
    }

    closeDialog()

    if (hasActiveTasks.value) {
      minimized.value = true
    }
  }
)

watch(
  [() => visible.value, () => uploadMode.value],
  ([dialogVisible, mode], [prevVisible, prevMode]) => {
    if (dialogVisible !== true || mode !== 'folder') {
      return
    }
    if (prevVisible === true && prevMode === 'folder') {
      return
    }

    console.info('[upload][folder] 触发选择文件夹')
    nextTick(() => {
      openFolderPicker()
      uploadMode.value = ''
    })
  }
)
</script>

<style scoped>
:global(.zf-upload-dialog__dialog) {
  @apply flex w-11/12 max-w-4xl flex-col md:w-5/6 lg:max-w-5xl xl:max-w-6xl;
  max-height: 90vh;
  transition: box-shadow 0.16s ease;
}

:global(.zf-upload-dialog__dialog .el-dialog__body) {
  @apply flex min-h-0 flex-1 flex-col;
}

:global(.zf-upload-dialog__dialog .zf-dialog__content) {
  @apply flex min-h-0 flex-1 flex-col;
}

:global(.zf-upload-dialog__dialog--drop-active) {
  box-shadow:
    0 0 0 2px rgb(var(--zfile-primary-rgb)),
    0 0 0 8px rgb(var(--zfile-primary-rgb) / 10%),
    var(--el-dialog-box-shadow);
}

:global(.zf-upload-dialog__dialog.zf-dialog--fullscreen) {
  @apply w-full max-w-none;
  max-height: none;
}

.zf-upload-dialog__dest {
  @apply flex min-w-0 items-center gap-3 px-5 pt-3.5 text-[13px] text-secondary;
}

.zf-upload-dialog__path {
  @apply min-w-0 truncate text-regular;
}

.zf-upload-dialog__path b {
  @apply font-semibold text-primary;
}

.zf-upload-dialog__ignored {
  @apply flex shrink-0 items-center gap-1.5 text-xs text-secondary;
}

.zf-upload-dialog__ignored button,
.zf-upload-dialog__link {
  @apply shrink-0 text-zp hover:underline;
}

.zf-upload-dialog__ignored-list {
  @apply mx-5 mt-2 grid max-h-[132px] gap-1 overflow-y-auto rounded-zf-md bg-zf-hover px-2.5 py-2 text-xs;
}

.zf-upload-dialog__ignored-list > div {
  @apply flex justify-between gap-3 text-regular;
}

.zf-upload-dialog__ignored-list code {
  @apply shrink-0 font-mono text-warning;
}

.zf-upload-dialog__tip {
  @apply mx-5 mt-3 flex items-center gap-2.5 rounded-zf-md border border-zp/30 bg-zp/5 py-2 pl-3 pr-2 text-xs text-regular;
}

.zf-upload-dialog__empty {
  @apply flex flex-1 flex-col px-5 pb-5 pt-3.5;
}

@media (max-width: 767px) {
  .zf-upload-dialog__dest {
    @apply flex-wrap gap-y-1 px-4 pt-3;
  }

  .zf-upload-dialog__ignored-list,
  .zf-upload-dialog__tip {
    @apply mx-4;
  }

  .zf-upload-dialog__tip {
    @apply flex-wrap;
  }

  .zf-upload-dialog__empty {
    @apply px-4 pb-4 pt-3;
  }
}
</style>
