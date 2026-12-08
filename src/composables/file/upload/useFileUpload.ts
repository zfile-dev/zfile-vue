import { runBlockingTask } from '~/composables/useBlockingTask'
import { newFolderReq, checkUploadConflictsReq } from '~/api/home/file-operator'
import MessageBox from '~/components/messageBox/messageBox'
import type {
  EmptyDirectoryEntry,
  UploadEntry,
  UploadEntryFile,
} from '~/composables/file/upload/dataTransferParser'
import useFilePwd from '~/composables/file/useFilePwd'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'
import useRouterData from '~/composables/useRouterData'
import { useUploadService } from '~/services/upload/UploadService'
import type {
  ConflictStrategy,
  UploadBatchFinishedPayload,
  UploadConflictCheckItem,
  UploadConflictCheckResult,
  UploadConflictResolution,
  UploadTask,
  UploadTransport,
} from '~/services/upload/types'
import useStorageConfigStore from '~/stores/storage-config'
import { concatPath, normalizeAbsolutePath, removeDuplicateSeparator } from '~/utils'
import { filterIgnoredFiles } from '~/utils/uploadIgnoreFilter'
import type { IgnoredFileInfo } from '~/utils/uploadIgnoreFilter'
import { escapeHtml } from '~/utils/html'

type UploadMode = '' | 'folder'
type UploadTriggerSource = 'manual' | 'drop' | 'paste'
type UploadBatchFinishedHandler = (_payload: UploadBatchFinishedPayload) => void
export type UploadPreparingPhase = 'scan' | 'folder' | 'check'
export type UploadConflictSource = 'precheck' | 'late'

const folderOnlyBatchHandlers = new Set<UploadBatchFinishedHandler>()

export interface UploadPreparingState {
  phase: UploadPreparingPhase
  found: number
}

interface UploadDialogBeforeParam {
  file: File
  uploadBasePath?: string
  storageKeySnapshot?: string
  uploadTypeSnapshot?: UploadTransport
  isResumableSnapshot?: boolean
  conflictStrategy?: ConflictStrategy
  nameOverride?: string
}

const uploadFileTypeSortMap: Record<UploadTask['status'], number> = {
  conflict: 0,
  error: 1,
  uploading: 2,
  waiting: 3,
  finished: 4,
}

const uploadService = useUploadService()
const storageConfigStore = useStorageConfigStore()
const { storageKey, currentPath } = useRouterData()
const { getPathPwd } = useFilePwd()
const toast = useToast()

const conflictDialogVisible = ref(false)
const conflictList = ref<UploadConflictCheckResult[]>([])
const conflictSource = ref<UploadConflictSource>('precheck')
let conflictResolver: ((_decisions: UploadConflictResolution[] | null) => void) | null = null
let lateConflictTasks: UploadTask[] = []
let lateConflictTimer: ReturnType<typeof setTimeout> | null = null

const visible = ref(false)
const minimized = ref(false)
const uploadMode = ref<UploadMode>('')
const dialogTriggerSource = ref<UploadTriggerSource>('manual')
const ignoredFiles = ref<IgnoredFileInfo[]>([])
const uploadPreparing = ref<UploadPreparingState | null>(null)
const networkOnline = useOnline()
const networkPausedTaskIds = ref(new Set<number>())

const dropPastePreference = useStorage<'widget' | 'dialog'>(
  'zfile-upload-drop-paste-mode-v2',
  'dialog'
)
registerUserPreference({
  key: 'zfile-upload-drop-paste-mode-v2',
  ref: dropPastePreference,
})

let _isMinimizeTransition = false

const hasTasks = computed(() => (uploadService.stats.value?.totalSize || 0) > 0)
const hasActiveTasks = computed(() => {
  const stats = uploadService.stats.value
  return (stats?.totalUploading || 0) + (stats?.totalWaiting || 0) + (stats?.totalConflict || 0) > 0
})
const isUploadOffline = computed(() => !networkOnline.value && hasActiveTasks.value)

const pauseTasksForOffline = () => {
  const ids = uploadService
    .getTaskList()
    .filter(
      (task) =>
        (task.status === 'waiting' && !task.paused) ||
        (task.status === 'uploading' && task.isResumable)
    )
    .map((task) => task.index)
  if (ids.length === 0) {
    return
  }
  uploadService.pauseAllTasks()
  networkPausedTaskIds.value = new Set([...networkPausedTaskIds.value, ...ids])
}

const resumeTasksAfterOnline = () => {
  const ids = networkPausedTaskIds.value
  networkPausedTaskIds.value = new Set()
  uploadService.getTaskList().forEach((task) => {
    if (ids.has(task.index) && task.status === 'waiting' && task.paused) {
      uploadService.resumeTask(task.index)
    }
  })
}

watch(networkOnline, (online) => {
  if (online) {
    resumeTasksAfterOnline()
    return
  }
  pauseTasksForOffline()
})

const isNetworkPausedTask = (task: UploadTask) => {
  return task.status === 'waiting' && !!task.paused && networkPausedTaskIds.value.has(task.index)
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', (event) => {
    if (!hasActiveTasks.value && !uploadPreparing.value) {
      return
    }
    event.preventDefault()
    event.returnValue = ''
  })
}

const beforeUpload = (param: UploadDialogBeforeParam) => {
  uploadService.beforeUpload(
    param.file,
    param.uploadBasePath,
    param.storageKeySnapshot,
    param.uploadTypeSnapshot,
    param.isResumableSnapshot,
    param.conflictStrategy,
    param.nameOverride
  )
}

/** 弹窗只容纳一个待决请求。替换时要用 null 结束上一个请求，否则调用方会一直等待。 */
const openConflictDialog = (
  conflicts: UploadConflictCheckResult[],
  source: UploadConflictSource
): Promise<UploadConflictResolution[] | null> => {
  if (conflictResolver) {
    const prev = conflictResolver
    conflictResolver = null
    prev(null)
  }
  conflictSource.value = source
  conflictList.value = conflicts
  conflictDialogVisible.value = true
  return new Promise((resolve) => {
    conflictResolver = resolve
  })
}

const handleConflictConfirm = (decisions: UploadConflictResolution[]) => {
  conflictDialogVisible.value = false
  const resolve = conflictResolver
  conflictResolver = null
  resolve?.(decisions)
}

const handleConflictCancel = () => {
  conflictDialogVisible.value = false
  const resolve = conflictResolver
  conflictResolver = null
  resolve?.(null)
}

const buildPathPasswordMap = (paths: string[]): Record<string, string> => {
  const map: Record<string, string> = {}
  for (const path of paths) {
    if (map[path] !== undefined) {
      continue
    }
    const pwd = getPathPwd(path)
    if (pwd) {
      map[path] = pwd
    }
  }
  return map
}

/** 取消选择时保留冲突任务，用户可稍后继续处理。 */
const flushLateConflicts = async () => {
  if (conflictResolver) {
    lateConflictTimer = setTimeout(() => void flushLateConflicts(), 300)
    return
  }
  const tasks = lateConflictTasks
  lateConflictTasks = []
  if (tasks.length === 0) {
    return
  }
  const conflicts: UploadConflictCheckResult[] = tasks.map((task) => ({
    id: String(task.index),
    path: task.uploadPath,
    name: task.name,
    size: task.size,
    exists: true,
    existingType: task.directoryConflict ? 'FOLDER' : 'FILE',
    suggestedName: task.suggestedName,
    directoryConflict: !!task.directoryConflict,
    writable: true,
  }))
  const decisions = await openConflictDialog(conflicts, 'late')
  if (decisions === null) {
    return
  }
  const decisionMap = new Map(decisions.map((d) => [d.id, d]))
  tasks.forEach((task) => {
    const decision = decisionMap.get(String(task.index))
    if (!decision || decision.action === 'skip') {
      uploadService.cancelTask(task.index)
      return
    }
    uploadService.resolveConflict(task.index, decision.action, decision.finalName)
  })
}

const resolveConflictUpload = (task: UploadTask) => {
  if (!lateConflictTasks.some((item) => item.index === task.index)) {
    lateConflictTasks.push(task)
  }
  if (lateConflictTimer) {
    clearTimeout(lateConflictTimer)
    lateConflictTimer = null
  }
  void flushLateConflicts()
}

const resolveAllConflictUploads = () => {
  uploadService.getTaskList().forEach((task) => {
    if (
      task.status === 'conflict' &&
      !lateConflictTasks.some((item) => item.index === task.index)
    ) {
      lateConflictTasks.push(task as UploadTask)
    }
  })
  if (lateConflictTimer) {
    clearTimeout(lateConflictTimer)
    lateConflictTimer = null
  }
  void flushLateConflicts()
}

uploadService.on('task:conflict', (task) => {
  if (!lateConflictTasks.some((item) => item.index === task.index)) {
    lateConflictTasks.push(task)
  }
  if (lateConflictTimer) {
    clearTimeout(lateConflictTimer)
  }
  lateConflictTimer = setTimeout(() => void flushLateConflicts(), 200)
})

const openUploadDialog = () => {
  dialogTriggerSource.value = 'manual'
  uploadMode.value = ''
  minimized.value = false
  visible.value = true
}

const openUploadFolderDialog = () => {
  dialogTriggerSource.value = 'manual'
  uploadMode.value = 'folder'
  minimized.value = false
  visible.value = true
}

const minimizeUpload = () => {
  _isMinimizeTransition = true
  visible.value = false
  minimized.value = true
}

const expandUpload = () => {
  dialogTriggerSource.value = 'manual'
  minimized.value = false
  visible.value = true
}

const dismissWidget = () => {
  minimized.value = false
}

const consumeMinimizeFlag = () => {
  const val = _isMinimizeTransition
  _isMinimizeTransition = false
  return val
}

const resetDialogTriggerSource = () => {
  dialogTriggerSource.value = 'manual'
}

const setDropPastePreference = (mode: 'widget' | 'dialog') => {
  dropPastePreference.value = mode
}

const enableDropPasteWidgetMode = () => {
  setDropPastePreference('widget')
}

const enableDropPasteDialogMode = () => {
  setDropPastePreference('dialog')
}

const isUploadEntryFile = (item: UploadEntry): item is UploadEntryFile => {
  return item instanceof File
}

const getUploadEntryPath = (item: UploadEntry) => {
  if (isUploadEntryFile(item)) {
    return item.dropUploadPath || item.webkitRelativePath || item.path
  }
  return item.path
}

const presentUploadSurface = (source?: string) => {
  const isDropPaste = source === 'drop' || source === 'paste'
  const dialogAlreadyOpen = visible.value
  dialogTriggerSource.value = isDropPaste ? source : 'manual'
  if (isDropPaste && dropPastePreference.value === 'widget' && !dialogAlreadyOpen) {
    visible.value = false
    minimized.value = true
    return
  }
  minimized.value = false
  visible.value = true
}

const beginUploadPreparing = (source: 'drop' | 'paste' | 'folder-picker') => {
  presentUploadSurface(source)
  uploadPreparing.value = { phase: 'scan', found: 0 }
}

const endUploadPreparing = () => {
  uploadPreparing.value = null
}

const setUploadPreparingPhase = (phase: UploadPreparingPhase, found: number) => {
  uploadPreparing.value = { phase, found }
}

const handleUploadFileList = async (
  fileList: UploadEntry[],
  { source }: { source?: string } = {}
) => {
  try {
    await enqueueUploadFileList(fileList, source)
  } finally {
    endUploadPreparing()
  }
}

const enqueueUploadFileList = async (fileList: UploadEntry[], source?: string) => {
  if (!Array.isArray(fileList) || fileList.length === 0) {
    console.info('[upload][drop-paste] 空文件列表，无需处理', { source })
    return
  }

  const uploadBasePathSnapshot = removeDuplicateSeparator(currentPath.value || '/')
  const storageKeySnapshot = storageKey.value
  const uploadTypeSnapshot = storageConfigStore.folderConfig.metadata.uploadType || 'PROXY'
  const needCreateFolderBeforeUploadSnapshot =
    storageConfigStore.folderConfig.metadata.needCreateFolderBeforeUpload === true
  const isResumableSnapshot =
    storageConfigStore.folderConfig.metadata.resumableUpload === false
      ? false
      : ['PROXY', 'UPYUN', 'MICROSOFT', 'S3'].includes(uploadTypeSnapshot)

  let uploadEntries = [...fileList]
  console.info('[upload][drop-paste] 待处理文件', {
    source,
    count: uploadEntries.length,
    uploadBasePath: uploadBasePathSnapshot,
    storageKey: storageKeySnapshot,
    uploadType: uploadTypeSnapshot,
    needCreateFolderBeforeUpload: needCreateFolderBeforeUploadSnapshot,
  })

  if (!storageConfigStore.permission.newFolder) {
    uploadEntries = uploadEntries.filter((item) => {
      const pathStr = getUploadEntryPath(item)
      if (!pathStr) {
        return true
      }
      return normalizeAbsolutePath(pathStr).split('/').length <= 2
    })
    if (uploadEntries.length === 0) {
      console.info('[upload][drop-paste] 无新建目录权限，过滤后无可上传文件', {
        source,
      })
      return
    }
  }

  let filesToUpload = uploadEntries.filter(isUploadEntryFile)
  const emptyDirectoryEntries = uploadEntries.filter(
    (item): item is EmptyDirectoryEntry => !isUploadEntryFile(item)
  )

  const ignorePatterns = storageConfigStore.globalConfig.uploadIgnorePatterns
  if (ignorePatterns) {
    const [filtered, ignoredInfos] = filterIgnoredFiles(filesToUpload, ignorePatterns, (file) => {
      return file.dropUploadPath || file.webkitRelativePath || file.name
    })
    if (ignoredInfos.length > 0) {
      console.info('[upload] 已忽略文件:', ignoredInfos)
      ignoredFiles.value.push(...ignoredInfos)
    }
    filesToUpload = filtered
    if (filesToUpload.length === 0 && emptyDirectoryEntries.length === 0) {
      console.info('[upload] 所有文件均被忽略规则过滤', { source })
      return
    }
  }

  if (filesToUpload.length > 100) {
    const action = await MessageBox.confirm(
      `文件数量为 ${filesToUpload.length} 个，是否确认上传？`,
      '上传文件',
      {
        confirmButtonText: '上传',
        cancelButtonText: '取消',
        type: 'success',
      }
    ).catch(() => 'cancel')
    if (action !== 'confirm') {
      console.info('[upload][drop-paste] 用户取消批量上传确认', { source })
      return
    }
  }

  const createdFolderSet = new Set<string>()
  const addFolderWithAncestors = (folderPath: string) => {
    let prePath = ''
    for (const subPath of folderPath.split('/')) {
      if (subPath) {
        prePath = `${prePath}/${subPath}`
        createdFolderSet.add(prePath)
      }
    }
  }

  if (needCreateFolderBeforeUploadSnapshot) {
    filesToUpload.forEach((file) => {
      const pathStr = file.webkitRelativePath || file.dropUploadPath
      if (pathStr) {
        addFolderWithAncestors(pathStr.substring(0, pathStr.lastIndexOf('/')))
      }
    })
  }

  emptyDirectoryEntries.forEach((item) => {
    if (needCreateFolderBeforeUploadSnapshot) {
      addFolderWithAncestors(item.path)
    } else {
      createdFolderSet.add(normalizeAbsolutePath(item.path))
    }
  })

  console.log('[upload] 要提前创建的文件夹:', createdFolderSet)

  const handleCreateFolders = async (folderPathList: Iterable<string>) => {
    if (!storageConfigStore.permission.newFolder) {
      console.info('[upload] 无新建目录权限，已跳过提前创建文件夹')
      return true
    }

    for (const path of folderPathList) {
      if (!path) {
        continue
      }
      const basePath = path.substring(0, path.lastIndexOf('/'))
      const pathName = path.substring(path.lastIndexOf('/') + 1)
      const param = {
        storageKey: storageKeySnapshot,
        path: concatPath(uploadBasePathSnapshot, basePath),
        name: pathName,
      }
      console.log('[upload] 创建文件夹: path:', param.path, ', name:', param.name)
      try {
        await newFolderReq(param)
        console.log('[upload] 创建文件夹成功:', path)
      } catch (e) {
        console.error('[upload] 创建文件夹失败:', path, e)
        return false
      }
    }
    return true
  }

  if (filesToUpload.length === 0 && createdFolderSet.size === 0) {
    console.info('[upload][drop-paste] 去除空目录后无可上传文件', { source })
    return
  }

  if (createdFolderSet.size > 0) {
    if (!uploadPreparing.value) {
      presentUploadSurface(source)
    }
    setUploadPreparingPhase('folder', filesToUpload.length)
    if (!(await handleCreateFolders(createdFolderSet))) {
      console.warn('[upload] 创建文件夹失败，整批上传已取消', { source })
      return
    }
  }

  if (filesToUpload.length === 0) {
    console.log('[upload] 只包含空文件夹，创建完成后无需上传文件')
    if (storageKeySnapshot && storageConfigStore.permission.newFolder) {
      folderOnlyBatchHandlers.forEach((handler) =>
        handler({
          successTargets: [{ storageKey: storageKeySnapshot, path: uploadBasePathSnapshot }],
          hasError: false,
          finishedAt: Date.now(),
        })
      )
    }
    return
  }

  if (!uploadPreparing.value) {
    presentUploadSurface(source)
  }

  if (!storageKeySnapshot) {
    console.warn('[upload] 缺少存储源标识，已取消上传', { source })
    return
  }

  const checkItems: UploadConflictCheckItem[] = filesToUpload.map((file, idx) => ({
    id: `precheck-${idx}`,
    path: uploadService.resolveUploadDir(file, uploadBasePathSnapshot),
    name: file.name,
    size: file.size,
    type: 'FILE',
  }))

  let checkResults: UploadConflictCheckResult[] = []
  setUploadPreparingPhase('check', filesToUpload.length)
  try {
    const res = await checkUploadConflictsReq(
      {
        storageKey: storageKeySnapshot,
        items: checkItems,
        pathPasswordMap: buildPathPasswordMap(checkItems.map((item) => item.path)),
      },
      { showDefaultMsg: false }
    )
    checkResults = (res?.data as UploadConflictCheckResult[]) || []
  } catch (e) {
    console.warn('[upload] 冲突预检失败，按 failOnExist 入队兜底', e)
    checkResults = []
  }

  const resultMap = new Map(checkResults.map((result) => [result.id, result]))
  const sizeMap = new Map(checkItems.map((item) => [item.id, item.size]))
  const conflicts = checkResults
    .filter((result) => result.exists || result.batchConflict)
    .map((result) => ({ ...result, size: sizeMap.get(result.id) }))

  let decisionMap = new Map<string, UploadConflictResolution>()
  if (conflicts.length > 0) {
    const decisions = await openConflictDialog(conflicts, 'precheck')
    if (decisions === null) {
      console.info('[upload] 用户取消冲突处理，整批上传已取消', { source })
      return
    }
    decisionMap = new Map(decisions.map((decision) => [decision.id, decision]))
  }

  const unwritableResults = checkResults.filter((result) => result.writable === false)
  if (unwritableResults.length > 0) {
    const MAX_LISTED = 5
    const listed = unwritableResults
      .slice(0, MAX_LISTED)
      .map((result) => `${result.name}（${result.message || '无法写入'}）`)
      .join('、')
    const more = unwritableResults.length > MAX_LISTED ? ` 等共 ${unwritableResults.length} 个` : ''
    toast.warning(`部分文件无法上传，已跳过：${listed}${more}`, {
      duration: 5000,
      grouping: true,
    })
  }

  filesToUpload.forEach((file, idx) => {
    const id = `precheck-${idx}`
    const result = resultMap.get(id)
    if (result && result.writable === false) {
      return
    }
    const decision = decisionMap.get(id)
    // 预检无冲突项默认 failOnExist：杜绝预检与上传之间被抢占造成的静默覆盖
    let conflictStrategy: ConflictStrategy = 'failOnExist'
    let nameOverride: string | undefined
    if (decision) {
      if (decision.action === 'skip') {
        return
      }
      conflictStrategy = decision.action === 'overwrite' ? 'overwrite' : 'rename'
      nameOverride = decision.action === 'rename' ? decision.finalName : undefined
    }
    beforeUpload({
      file,
      uploadBasePath: uploadBasePathSnapshot,
      storageKeySnapshot,
      uploadTypeSnapshot,
      isResumableSnapshot,
      conflictStrategy,
      nameOverride,
    })
  })
}

const uploadProgressInfoStatistics = uploadService.stats
const uploadMockMode = uploadService.mockMode
const taskList = uploadService.getTaskList()

const uploadProgressInfoSorted = computed(() => {
  const result: UploadTask[] = taskList.slice().map((item) => ({
    ...item,
  }))

  result.sort((a, b) => {
    const aStatus = a.status
    const bStatus = b.status
    if (aStatus !== bStatus) {
      return uploadFileTypeSortMap[aStatus] - uploadFileTypeSortMap[bStatus]
    }

    if (a.startTime !== b.startTime) {
      return a.startTime - b.startTime
    }

    return (a.endTime || 0) - (b.endTime || 0)
  })

  return result
})

const cancelUpload = (item: UploadTask) => {
  MessageBox.confirm(
    `是否确定取消文件 <span class="text-zp">${escapeHtml(item.name)}</span> 上传？`,
    '取消上传',
    {
      confirmButtonText: '取消上传',
      cancelButtonText: '返回',
      type: 'warning',
      dangerouslyUseHTMLString: true,
      callback: (action: string) => {
        if (action === 'confirm') {
          uploadService.cancelTask(item.index)
        }
      },
    }
  )
}

const pauseUpload = (item: UploadTask) => {
  uploadService.pauseTask(item.index)
}

const resumeUpload = (item: UploadTask) => {
  uploadService.resumeTask(item.index)
}

const pauseAllUploadTask = () => {
  return uploadService.pauseAllTasks()
}

const resumeAllUploadTask = () => {
  return uploadService.resumeAllTasks()
}

const cancelAllUploadTask = () => {
  return uploadService.cancelAllTasks()
}

const removeUploadFileByIndex = (index: number) => {
  uploadService.removeTask(index)
}

const clearALlFinishedUploadFile = () => {
  return uploadService.clearFinishedTasks()
}

const clearALlErrorUploadFile = () => {
  return uploadService.clearErrorTasks()
}

const loadMockUploadTasks = () => {
  return uploadService.loadMockTasks()
}

const clearMockUploadTasks = () => {
  return uploadService.clearMockTasks()
}

const retryUpload = (item: UploadTask) => {
  uploadService.retryTask(item)
}

const retryAllErrorUploads = () => {
  const errorTasks = uploadService.getTaskList().filter((task) => task.status === 'error')
  errorTasks.forEach((task) => uploadService.retryTask(task as UploadTask))
  return errorTasks.length
}

const onUploadBatchFinished = (handler: UploadBatchFinishedHandler) => {
  const disposeServiceListener = uploadService.on('batch:finished', handler)
  folderOnlyBatchHandlers.add(handler)
  return () => {
    disposeServiceListener()
    folderOnlyBatchHandlers.delete(handler)
  }
}

const silentUploadFile = (
  file: File,
  hooks?: { onSuccess?: () => void; onError?: (_err: unknown) => void }
): Promise<void> => {
  return runBlockingTask(
    () =>
      uploadService
        .silentUploadFile(file, {
          onSuccess: () => {
            toast.success('保存成功')
            hooks?.onSuccess?.()
          },
          onError: (err: unknown) => {
            toast.error('保存失败：' + uploadService.formatErrorMessage(err))
            hooks?.onError?.(err)
          },
        })
        .then(() => undefined)
        .catch(() => undefined),
    { text: '正在保存…' }
  )
}

const resetIgnoredCount = () => {
  ignoredFiles.value = []
}

export default function useFileUpload() {
  return {
    visible,
    minimized,
    uploadMode,
    dialogTriggerSource,
    dropPastePreference,
    setDropPastePreference,
    enableDropPasteWidgetMode,
    enableDropPasteDialogMode,
    hasTasks,
    hasActiveTasks,
    ignoredFiles,
    resetIgnoredCount,
    openUploadDialog,
    openUploadFolderDialog,
    minimizeUpload,
    expandUpload,
    dismissWidget,
    consumeMinimizeFlag,
    resetDialogTriggerSource,
    cancelUpload,
    handleUploadFileList,
    uploadProgressInfoSorted,
    uploadProgressInfoStatistics,
    uploadMockMode,
    pauseAllUploadTask,
    resumeAllUploadTask,
    cancelAllUploadTask,
    loadMockUploadTasks,
    clearMockUploadTasks,
    clearALlFinishedUploadFile,
    clearALlErrorUploadFile,
    removeUploadFileByIndex,
    retryUpload,
    onUploadBatchFinished,
    pauseUpload,
    resumeUpload,
    silentUploadFile,
    conflictDialogVisible,
    conflictList,
    conflictSource,
    resolveAllConflictUploads,
    retryAllErrorUploads,
    uploadPreparing,
    beginUploadPreparing,
    endUploadPreparing,
    isUploadOffline,
    isNetworkPausedTask,
    handleConflictConfirm,
    handleConflictCancel,
    resolveConflictUpload,
  }
}
