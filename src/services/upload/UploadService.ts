import { computed, reactive, readonly, ref } from 'vue'
import mitt, { type Emitter } from 'mitt'
import { uploadFileReq, uploadEmptyFileReq, prepareUploadFileReq } from '~/api/home/file-operator'
import { removeDuplicateSeparator } from '~/utils'
import useStorageConfigStore from '~/stores/storage-config'
import useGlobalConfigStore from '~/stores/global-config'
import useRouterData from '~/composables/useRouterData'
import { getToken, getTokenKey } from '~/utils/auth'
import type {
  ConflictStrategy,
  UploadAdapterHandle,
  UploadBatchFinishedTarget,
  UploadProgressPayload,
  UploadTask,
  UploadTransport,
} from './types'
import type { UploadServiceEventPayloads } from './types'
import { getUploadAdapter } from './adapters'
import { buildUploadMockTasks } from './mockTasks'
import { parseUploadError, isUploadConflictError } from './UploadErrorParser'
import { calculateUploadSpeed, type SpeedWindow } from './UploadSpeedCalculator'

const RESUMABLE_UPLOAD_TYPES: UploadTransport[] = ['PROXY', 'UPYUN', 'MICROSOFT', 'S3']

const PROGRESS_UPDATE_INTERVAL = 300

type SilentUploadHooks = {
  onSuccess?: () => void
  onError?: (_err: unknown) => void
}

type UploadTaskWithStorageKey = UploadTask & {
  storageKeySnapshot: string
}

type UploadPathFile = File & {
  webkitRelativePath?: string
  dropUploadPath?: string
}

type AdapterCleanupMode = 'cancel' | 'complete' | 'dispose'

type UploadPrepareResultPayload = {
  uploadUrl?: string
  finalName?: string
  skipped?: boolean
  renamed?: boolean
}

class UploadService {
  private storageConfigStore = useStorageConfigStore()
  private globalConfigStore = useGlobalConfigStore()
  private routerData = useRouterData()
  private tasks = reactive<UploadTask[]>([])
  private pendingQueue = reactive<UploadTask[]>([])
  private adapterHandleMap = new Map<number, UploadAdapterHandle>()
  private lastProgressUpdateMap = new Map<number, number>()
  private batchInProgress = false
  private batchHasError = false
  private batchSuccessTargetMap = new Map<string, UploadBatchFinishedTarget>()
  private uploadIndex = 0
  private readonly resumableUploadTypes = RESUMABLE_UPLOAD_TYPES
  private emitter: Emitter<UploadServiceEventPayloads> = mitt<UploadServiceEventPayloads>()
  public readonly mockMode = ref(false)

  public readonly stats = computed(() => {
    const totalSize = this.tasks.length
    let totalUploading = 0
    let totalFinish = 0
    let totalWaiting = 0
    let totalPaused = 0
    let totalQueued = 0
    let totalError = 0
    let totalConflict = 0

    this.tasks.forEach((task) => {
      if (task.status === 'uploading') {
        totalUploading += 1
      } else if (task.status === 'finished') {
        totalFinish += 1
      } else if (task.status === 'waiting') {
        totalWaiting += 1
        if (task.paused) {
          totalPaused += 1
        } else {
          totalQueued += 1
        }
      } else if (task.status === 'error') {
        totalError += 1
      } else if (task.status === 'conflict') {
        totalConflict += 1
      }
    })

    const totalUploadingAndWaiting = totalUploading + totalWaiting

    return {
      totalSize,
      totalUploading,
      totalFinish,
      totalWaiting,
      totalPaused,
      totalQueued,
      totalError,
      totalConflict,
      totalUploadingAndWaiting,
    }
  })

  public getTaskList() {
    return readonly(this.tasks)
  }

  public on<Event extends keyof UploadServiceEventPayloads>(
    event: Event,
    handler: (_payload: UploadServiceEventPayloads[Event]) => void
  ) {
    this.emitter.on(event, handler)
    return () => this.emitter.off(event, handler)
  }

  public off<Event extends keyof UploadServiceEventPayloads>(
    event: Event,
    handler: (_payload: UploadServiceEventPayloads[Event]) => void
  ) {
    this.emitter.off(event, handler)
  }

  public beforeUpload(
    file: File,
    uploadBasePath?: string,
    storageKeySnapshot?: string,
    uploadTypeSnapshot?: UploadTransport,
    isResumableSnapshot?: boolean,
    conflictStrategy?: ConflictStrategy,
    nameOverride?: string
  ) {
    const resolvedUploadBasePath = removeDuplicateSeparator(
      uploadBasePath || this.routerData.currentPath.value || '/'
    )
    const resolvedStorageKey = storageKeySnapshot || this.routerData.storageKey.value
    if (!resolvedStorageKey) {
      this.logUploadError('service.enqueue.missing-storage-key', {
        name: file.name,
        uploadBasePath: resolvedUploadBasePath,
      })
      return
    }
    const uploadPath = this.resolveUploadPath(file, resolvedUploadBasePath)
    const fileIndex = this.uploadIndex++
    const uploadType = uploadTypeSnapshot || this.getCurrentUploadType()
    const isResumable =
      typeof isResumableSnapshot === 'boolean'
        ? isResumableSnapshot
        : this.isResumableUploadType(uploadType)

    const task: UploadTaskWithStorageKey = {
      index: fileIndex,
      file,
      name: nameOverride || file.name,
      size: file.size,
      loaded: 0,
      progress: 0,
      speed: '-',
      status: 'waiting',
      paused: false,
      startTime: Date.now(),
      uploadBasePath: resolvedUploadBasePath,
      uploadPath,
      transport: uploadType,
      isResumable,
      isProxyUpload: uploadType === 'PROXY',
      silent: false,
      msg: '',
      conflictStrategy,
      storageKeySnapshot: resolvedStorageKey,
    }

    this.tasks.push(task)
    this.pendingQueue.push(task)
    this.startBatchIfNeeded()
    this.emitter.emit('task:enqueue', task)
    this.emitQueueSnapshot()
    this.schedulePendingTasks()
  }

  public async silentUploadFile(file: File, hooks: SilentUploadHooks = {}) {
    const uploadPath = this.resolveUploadPath(file)
    const uploadType = this.getCurrentUploadType()
    const storageKey = this.routerData.storageKey.value
    if (!storageKey) {
      const errMsg = '缺少存储源标识，无法上传'
      this.logUploadError('service.silent.missing-storage-key', {
        name: file.name,
        uploadPath,
      })
      hooks.onError?.(errMsg)
      throw new Error(errMsg)
    }
    const payload = {
      storageKey,
      path: uploadPath,
      name: file.name,
      size: file.size,
    }

    if (file.size === 0 && (uploadType === 'PROXY' || uploadType === 'MICROSOFT')) {
      try {
        await uploadEmptyFileReq({ storageKey, path: uploadPath, name: file.name })
        hooks.onSuccess?.()
        return
      } catch (err) {
        hooks.onError?.(err)
        throw err
      }
    }

    try {
      const res = await uploadFileReq(payload)
      const silentTask: UploadTaskWithStorageKey = {
        index: this.uploadIndex++,
        file,
        name: file.name,
        size: file.size,
        loaded: 0,
        progress: 0,
        speed: '-',
        status: 'uploading',
        paused: false,
        startTime: Date.now(),
        uploadPath,
        transport: uploadType,
        isResumable: this.isResumableUploadType(uploadType),
        isProxyUpload: uploadType === 'PROXY',
        silent: true,
        msg: '',
        storageKeySnapshot: storageKey,
      }
      await this.invokeAdapter({
        task: silentTask,
        adapterPayload: res?.data,
        silent: true,
        hooks,
      })
    } catch (err) {
      hooks.onError?.(err)
      throw err
    }
  }

  public pauseTask(taskId: number) {
    const task = this.getTask(taskId)
    if (!task) {
      return
    }
    if (this.pauseWaitingTask(task)) {
      return
    }
    if (task.status !== 'uploading' || !task.isResumable) {
      return
    }

    const handle = this.adapterHandleMap.get(taskId)
    handle?.pause?.()
    task.status = 'waiting'
    task.paused = true
    task.speed = '-'
    this.schedulePendingTasks()
  }

  public resumeTask(taskId: number) {
    const task = this.getTask(taskId)
    if (!task) {
      return
    }

    if (task.status === 'waiting' && task.paused) {
      task.paused = false
    }

    const queueIndex = this.pendingQueue.findIndex((item) => item.index === taskId)
    if (queueIndex !== -1) {
      const [queuedTask] = this.pendingQueue.splice(queueIndex, 1)
      this.emitQueueSnapshot()
      if (this.getUploadingCount() >= this.getMaxParallel()) {
        queuedTask.paused = false
        this.pendingQueue.splice(queueIndex, 0, queuedTask)
        this.emitQueueSnapshot()
        return
      }
      queuedTask.msg = ''
      queuedTask.status = 'uploading'
      queuedTask.paused = false
      queuedTask.startTime = Date.now()
      const handle = this.adapterHandleMap.get(taskId)
      if (handle?.resume) {
        handle.resume()
      } else {
        this.startTask(queuedTask)
      }
      return
    }

    const handle = this.adapterHandleMap.get(taskId)
    if (handle?.resume) {
      if (this.getUploadingCount() >= this.getMaxParallel()) {
        task.status = 'waiting'
        task.paused = false
        if (!this.pendingQueue.some((item) => item.index === taskId)) {
          this.pendingQueue.push(task)
          this.emitQueueSnapshot()
        }
        this.logUploadEvent('service.resume.enqueue', {
          taskId: task.index,
          name: task.name,
          uploading: this.getUploadingCount(),
          maxParallel: this.getMaxParallel(),
        })
        return
      }
      task.status = 'uploading'
      task.msg = ''
      task.paused = false
      task.startTime = Date.now()
      handle.resume()
      return
    }

    if (task.status === 'waiting') {
      task.paused = false
      if (!this.pendingQueue.some((item) => item.index === taskId)) {
        this.pendingQueue.push(task)
        this.emitQueueSnapshot()
      }
      this.logUploadEvent('service.resume.enqueue', {
        taskId: task.index,
        name: task.name,
      })
      this.schedulePendingTasks()
      return
    }

    this.retryTask(task)
  }

  public cancelTask(taskId: number) {
    const task = this.getTask(taskId)
    if (!task) {
      return
    }
    this.emitter.emit('task:cancel', task)
    this.removeTask(taskId, 'cancel')
    this.schedulePendingTasks()
    this.finishBatchIfIdle()
  }

  public removeTask(taskId: number, cleanupMode: AdapterCleanupMode = 'dispose') {
    const task = this.getTask(taskId)
    const idx = this.tasks.findIndex((item) => item.index === taskId)
    if (idx !== -1) {
      this.tasks.splice(idx, 1)
    }
    const queueIdx = this.pendingQueue.findIndex((item) => item.index === taskId)
    if (queueIdx !== -1) {
      this.pendingQueue.splice(queueIdx, 1)
    }
    this.cleanupAdapter(taskId, cleanupMode)
    if (task) {
      this.emitter.emit('task:remove', task)
    }
    this.emitQueueSnapshot()
    this.finishBatchIfIdle()
  }

  public clearFinishedTasks() {
    let deleteCount = 0
    for (let i = this.tasks.length - 1; i >= 0; i--) {
      const task = this.tasks[i]
      if (task.status === 'finished') {
        deleteCount++
        this.tasks.splice(i, 1)
        this.adapterHandleMap.delete(task.index)
      }
    }
    return deleteCount
  }

  public clearErrorTasks() {
    let deleteCount = 0
    for (let i = this.tasks.length - 1; i >= 0; i--) {
      const task = this.tasks[i]
      if (task.status !== 'error') {
        continue
      }
      deleteCount++
      this.tasks.splice(i, 1)
      this.adapterHandleMap.delete(task.index)
      const queueIdx = this.pendingQueue.findIndex((item) => item.index === task.index)
      if (queueIdx !== -1) {
        this.pendingQueue.splice(queueIdx, 1)
      }
    }
    this.emitQueueSnapshot()
    this.logUploadEvent('bulk.clearError', { deleteCount })
    return deleteCount
  }

  public pauseAllTasks() {
    let pausedCount = 0
    let skippedNotResumableUploading = 0

    // 先暂停所有排队任务，避免 pauseTask 触发 schedule 后又把队列拉起
    this.tasks.forEach((task) => {
      if (task.status !== 'waiting' || task.paused) {
        return
      }
      if (this.pauseWaitingTask(task)) {
        pausedCount += 1
      }
    })

    this.tasks.forEach((task) => {
      if (task.status !== 'uploading') {
        return
      }
      if (!task.isResumable) {
        skippedNotResumableUploading += 1
        return
      }
      this.pauseTask(task.index)
      pausedCount += 1
    })

    this.logUploadEvent('bulk.pause', {
      pausedCount,
      skippedNotResumableUploading,
    })
    return { pausedCount, skippedNotResumableUploading }
  }

  public resumeAllTasks() {
    let resumedCount = 0
    this.tasks.forEach((task) => {
      if (task.status === 'waiting' && task.paused) {
        this.resumeTask(task.index)
        resumedCount += 1
      }
    })
    this.logUploadEvent('bulk.resume', { resumedCount })
    return { resumedCount }
  }

  public cancelAllTasks() {
    // 先清空队列，避免 cancelTask 触发 schedule 后又把任务拉起
    if (this.pendingQueue.length > 0) {
      this.pendingQueue.splice(0, this.pendingQueue.length)
      this.emitQueueSnapshot()
    }

    const taskIds = this.tasks
      .filter((task) => ['uploading', 'waiting', 'conflict'].includes(task.status))
      .map((task) => task.index)

    taskIds.forEach((taskId) => this.cancelTask(taskId))

    this.logUploadEvent('bulk.cancel', { canceledCount: taskIds.length })
    return { canceledCount: taskIds.length }
  }

  public loadMockTasks() {
    if (!this.isDevEnv()) {
      this.logUploadEvent('mock.skip', {
        reason: 'not-dev',
        env: this.globalConfigStore.zfileConfig?.env,
      })
      return { enabled: false, count: 0 }
    }

    const resetState = () => {
      this.tasks.splice(0, this.tasks.length)
      this.pendingQueue.splice(0, this.pendingQueue.length)
      this.adapterHandleMap.clear()
      this.batchInProgress = false
      this.batchHasError = false
      this.batchSuccessTargetMap.clear()
      this.uploadIndex = 0
      this.emitQueueSnapshot()
    }

    resetState()
    this.mockMode.value = true

    const { tasks: mockTasks, nextIndex } = buildUploadMockTasks({
      startIndex: this.uploadIndex,
      now: Date.now(),
    })
    this.tasks.push(...mockTasks)
    this.uploadIndex = nextIndex
    this.logUploadEvent('mock.load', { count: mockTasks.length })
    return { enabled: true, count: mockTasks.length }
  }

  public clearMockTasks() {
    if (this.mockMode.value !== true) {
      return { cleared: false, count: 0 }
    }
    const count = this.tasks.length
    this.tasks.splice(0, this.tasks.length)
    this.pendingQueue.splice(0, this.pendingQueue.length)
    this.adapterHandleMap.clear()
    this.batchInProgress = false
    this.batchHasError = false
    this.batchSuccessTargetMap.clear()
    this.uploadIndex = 0
    this.mockMode.value = false
    this.emitQueueSnapshot()
    this.logUploadEvent('mock.clear', { count })
    return { cleared: true, count }
  }

  public retryTask(rawTask: UploadTask) {
    const task = this.getTask(rawTask.index)
    if (!task) {
      return
    }
    const taskWithStorage = task as UploadTaskWithStorageKey
    const uploadBasePath = task.uploadBasePath || task.uploadPath
    const file = task.file
    // 保留已落定的冲突策略与最终名(如重命名结果)，避免重试丢失用户的冲突决策
    const conflictStrategy = task.conflictStrategy
    const nameOverride = task.name !== file.name ? task.name : undefined
    this.removeTask(task.index)
    this.beforeUpload(
      file,
      uploadBasePath,
      taskWithStorage.storageKeySnapshot,
      task.transport,
      task.isResumable,
      conflictStrategy,
      nameOverride
    )
  }

  public formatErrorMessage(err: unknown) {
    return parseUploadError(err)
  }

  private schedulePendingTasks() {
    if (this.mockMode.value === true) {
      return
    }
    const maxParallel = this.getMaxParallel()
    let uploadingCount = this.getUploadingCount()

    while (uploadingCount < maxParallel && this.pendingQueue.length > 0) {
      const task = this.pendingQueue.shift()
      if (!task) {
        continue
      }
      this.emitQueueSnapshot()
      task.status = 'uploading'
      task.msg = ''
      task.paused = false
      task.startTime = Date.now()
      const handle = this.adapterHandleMap.get(task.index)
      if (handle?.resume) {
        this.logUploadEvent('service.queue.resume', {
          taskId: task.index,
          name: task.name,
        })
        handle.resume()
      } else {
        this.startTask(task)
      }
      uploadingCount += 1
    }
  }

  private startTask(task: UploadTask) {
    task.paused = false
    if (this.mockMode.value === true) {
      this.logUploadEvent('mock.start.skip', {
        taskId: task.index,
        name: task.name,
      })
      return
    }
    const storageKey = this.resolveTaskStorageKey(task)
    const conflictStrategy: ConflictStrategy = task.conflictStrategy || 'overwrite'
    // 空文件使用专用端点，绕开不接受零字节的 TUS 和 OneDrive 分片上传。
    if (task.size === 0 && (task.transport === 'PROXY' || task.transport === 'MICROSOFT')) {
      this.emitter.emit('task:start', task)
      uploadEmptyFileReq(
        { storageKey, path: task.uploadPath, name: task.name, conflictStrategy },
        { showDefaultMsg: false }
      )
        .then((res: Awaited<ReturnType<typeof uploadEmptyFileReq>>) => {
          const decision = res?.data as { skipped?: boolean; name?: string } | undefined
          if (decision?.skipped) {
            this.onTaskSkipped(task)
            return
          }
          if (decision?.name && decision.name !== task.name) {
            task.name = decision.name
          }
          this.onTaskSuccess(task)
        })
        .catch((err: unknown) => this.handleStartError(task, err))
      return
    }
    const payload = {
      storageKey,
      path: task.uploadPath,
      name: task.name,
      size: task.size,
      conflictStrategy,
    }
    this.emitter.emit('task:start', task)

    prepareUploadFileReq(payload, { showDefaultMsg: false })
      .then((res: Awaited<ReturnType<typeof prepareUploadFileReq>>) => {
        const result = res?.data as UploadPrepareResultPayload | undefined
        if (result?.skipped) {
          this.onTaskSkipped(task)
          return
        }
        // 后端可能因重命名策略落定了不同的最终名，同步到任务用于显示与 tus 元数据
        if (result?.finalName && result.finalName !== task.name) {
          task.name = result.finalName
        }
        return this.invokeAdapter({
          task,
          adapterPayload: result?.uploadUrl,
        })
      })
      .catch((err: unknown) => {
        this.handleStartError(task, err)
      })
  }

  private async invokeAdapter({
    task,
    adapterPayload,
    silent = false,
    hooks,
  }: {
    task: UploadTask
    adapterPayload: unknown
    silent?: boolean
    hooks?: SilentUploadHooks
  }) {
    if (task.transport === 'S3') {
      let parsedPayload: unknown = adapterPayload
      if (typeof parsedPayload === 'string') {
        try {
          parsedPayload = JSON.parse(parsedPayload)
        } catch (_) {
          parsedPayload = adapterPayload
        }
      }
      if (
        parsedPayload &&
        typeof parsedPayload === 'object' &&
        (parsedPayload as { mode?: unknown }).mode === 's3-single'
      ) {
        task.isResumable = false
      }
    }

    const adapter = getUploadAdapter(task.transport)
    if (!adapter) {
      this.onTaskError(task, '当前存储类型不支持上传')
      hooks?.onError?.('当前存储类型不支持上传')
      return
    }

    let handle: UploadAdapterHandle | void
    const storageKey = this.resolveTaskStorageKey(task)
    let cleanedUp = false
    const cleanupCurrentHandle = (
      cleanupMode: Extract<AdapterCleanupMode, 'complete' | 'dispose'>
    ) => {
      if (cleanedUp) {
        return
      }
      cleanedUp = true
      this.runAdapterCleanup(handle, task.index, task.name, cleanupMode)
    }

    handle = await adapter({
      task,
      file: task.file,
      storageKey,
      uploadPath: task.uploadPath,
      adapterOptions: this.buildAdapterOptions(task.transport, adapterPayload, task),
      silent,
      onProgress: (payload) => this.onTaskProgress(task, payload),
      onSuccess: () => {
        if (silent) {
          hooks?.onSuccess?.()
          cleanupCurrentHandle('complete')
        } else {
          this.onTaskSuccess(task)
        }
      },
      onError: (err) => {
        if (silent) {
          hooks?.onError?.(err)
          cleanupCurrentHandle('dispose')
        } else {
          this.handleStartError(task, err)
        }
      },
      logEvent: this.logUploadEvent,
      logError: this.logUploadError,
    })

    if (!silent && handle) {
      this.adapterHandleMap.set(task.index, handle)
    }
  }

  private buildAdapterOptions(
    uploadType: UploadTransport,
    adapterPayload: unknown,
    _task: UploadTask
  ) {
    if (uploadType === 'PROXY') {
      const endpoint = removeDuplicateSeparator(
        (this.globalConfigStore.serverAddress || '') +
          (this.storageConfigStore.globalConfig.tusUploadUri || '')
      )
      const configChunkSize = Number(this.storageConfigStore.globalConfig.tusChunkSize)
      const chunkSize =
        Number.isFinite(configChunkSize) && configChunkSize > 0 ? configChunkSize : undefined
      return {
        endpoint,
        chunkSize,
        headers: this.buildTusHeaders(),
      }
    }
    if (uploadType === 'S3') {
      return {
        uploadConfig: adapterPayload,
      }
    }
    if (uploadType === 'MICROSOFT') {
      return {
        uploadUrl: adapterPayload,
      }
    }
    if (uploadType === 'UPYUN') {
      return {
        uploadConfig: adapterPayload,
      }
    }
    return {}
  }

  private onTaskProgress(task: UploadTask, payload: UploadProgressPayload) {
    const now = Date.now()
    const lastUpdate = this.lastProgressUpdateMap.get(task.index) || 0
    const isComplete = payload.loaded >= payload.total

    if (!isComplete && now - lastUpdate < PROGRESS_UPDATE_INTERVAL) {
      return
    }
    this.lastProgressUpdateMap.set(task.index, now)

    task.size = payload.total
    task.loaded = payload.loaded
    task.progress = isComplete ? 100 : Math.floor((payload.loaded / payload.total) * 100)
    this.updateUploadSpeed(task, payload.loaded)
    if (task.isProxyUpload && isComplete) {
      task.msg = '上传完成，服务器中转中…'
    }
    this.emitter.emit('task:progress', { task, payload })
  }

  private onTaskSuccess(task: UploadTask) {
    task.progress = 100
    task.status = 'finished'
    task.endTime = Date.now()
    task.msg = ''
    this.recordBatchSuccessTarget(task)
    this.cleanupAdapter(task.index, 'complete')
    this.emitter.emit('task:success', task)
    this.schedulePendingTasks()
    this.finishBatchIfIdle()
  }

  private onTaskError(task: UploadTask, err: unknown) {
    task.status = 'error'
    task.endTime = Date.now()
    task.msg = parseUploadError(err)
    this.batchHasError = true
    this.cleanupAdapter(task.index, 'dispose')
    this.emitter.emit('task:error', { task, error: err })
    this.schedulePendingTasks()
    this.finishBatchIfIdle()
  }

  private handleStartError(task: UploadTask, err: unknown) {
    if (isUploadConflictError(err, task.conflictStrategy)) {
      this.onTaskConflict(task)
      return
    }
    this.onTaskError(task, err)
  }

  private onTaskSkipped(task: UploadTask) {
    task.status = 'finished'
    task.progress = 100
    task.loaded = task.size
    task.endTime = Date.now()
    task.speed = '-'
    task.msg = '已跳过（目标已存在）'
    task.skipped = true
    this.cleanupAdapter(task.index, 'complete')
    this.emitter.emit('task:success', task)
    this.schedulePendingTasks()
    this.finishBatchIfIdle()
  }

  private onTaskConflict(task: UploadTask) {
    task.status = 'conflict'
    task.endTime = Date.now()
    task.speed = '-'
    task.msg = '目标文件已存在，请选择处理方式'
    this.cleanupAdapter(task.index, 'dispose')
    this.emitter.emit('task:conflict', task)
    this.schedulePendingTasks()
  }

  public resolveConflict(
    taskId: number,
    action: 'overwrite' | 'rename' | 'skip',
    finalName?: string
  ) {
    const task = this.getTask(taskId)
    if (!task || task.status !== 'conflict') {
      return
    }
    if (action === 'skip') {
      this.removeTask(taskId)
      return
    }
    task.conflictStrategy = action
    if (action === 'rename' && finalName) {
      task.name = finalName
    }
    task.status = 'waiting'
    task.paused = false
    task.msg = ''
    task.progress = 0
    task.loaded = 0
    task.endTime = undefined
    if (!this.pendingQueue.some((item) => item.index === taskId)) {
      this.pendingQueue.push(task)
    }
    this.emitQueueSnapshot()
    this.startBatchIfNeeded()
    this.schedulePendingTasks()
  }

  public resolveUploadDir(file: File, uploadBasePath?: string): string {
    return this.resolveUploadPath(file, uploadBasePath)
  }

  private updateUploadSpeed(task: UploadTask, loaded: number) {
    if (!task.speedWindow) {
      task.speedWindow = [] as SpeedWindow[]
    }
    task.speed = calculateUploadSpeed(
      task.speedWindow as SpeedWindow[],
      loaded,
      task.startTime || Date.now()
    )
  }

  private cleanupAdapter(taskId: number, cleanupMode: AdapterCleanupMode = 'dispose') {
    const handle = this.adapterHandleMap.get(taskId)
    const task = this.getTask(taskId)
    this.runAdapterCleanup(handle, taskId, task?.name, cleanupMode)
    this.adapterHandleMap.delete(taskId)
    this.lastProgressUpdateMap.delete(taskId)
  }

  private runAdapterCleanup(
    handle: UploadAdapterHandle | void,
    taskId: number,
    taskName?: string,
    cleanupMode: AdapterCleanupMode = 'dispose'
  ) {
    if (!handle) {
      return
    }

    try {
      if (cleanupMode === 'cancel') {
        if (handle.cancel) {
          handle.cancel()
          return
        }
        handle.dispose?.()
        return
      }

      if (cleanupMode === 'complete') {
        if (handle.complete) {
          handle.complete()
          return
        }
        handle.dispose?.()
        return
      }

      handle.dispose?.()
    } catch (err) {
      this.logUploadError(`adapter.${cleanupMode}`, { taskId, name: taskName }, err)
    }
  }

  private emitQueueSnapshot() {
    this.emitter.emit('queue:update', this.pendingQueue.slice())
  }

  private startBatchIfNeeded() {
    if (this.batchInProgress || this.getActiveTaskCount() <= 0) {
      return
    }
    this.batchInProgress = true
    this.batchHasError = false
    this.batchSuccessTargetMap.clear()
    this.logUploadEvent('batch.start', {
      activeCount: this.getActiveTaskCount(),
    })
  }

  private finishBatchIfIdle() {
    if (!this.batchInProgress || this.getActiveTaskCount() > 0) {
      return
    }

    const payload = {
      successTargets: Array.from(this.batchSuccessTargetMap.values()),
      hasError: this.batchHasError,
      finishedAt: Date.now(),
    }

    this.logUploadEvent('batch.finish', {
      successTargetCount: payload.successTargets.length,
      hasError: payload.hasError,
    })

    this.batchInProgress = false
    this.batchHasError = false
    this.batchSuccessTargetMap.clear()
    this.emitter.emit('batch:finished', payload)
  }

  private recordBatchSuccessTarget(task: UploadTask) {
    const storageKey = this.resolveTaskStorageKey(task)
    const path = task.uploadPath

    if (!storageKey || !path) {
      return
    }

    const targetKey = this.buildBatchTargetKey(storageKey, path)
    this.batchSuccessTargetMap.set(targetKey, {
      storageKey,
      path,
    })
  }

  private buildBatchTargetKey(storageKey: string, path: string) {
    return `${storageKey}::${path}`
  }

  private resolveTaskStorageKey(task: UploadTask): string {
    const taskWithStorage = task as UploadTaskWithStorageKey
    return taskWithStorage.storageKeySnapshot
  }

  private getTask(taskId: number) {
    return this.tasks.find((item) => item.index === taskId)
  }

  private getCurrentUploadType(): UploadTransport {
    return this.storageConfigStore.folderConfig.metadata.uploadType || 'PROXY'
  }

  private getMaxParallel() {
    return Number(this.storageConfigStore.globalConfig.maxFileUploads) || 1
  }

  private getUploadingCount() {
    let result = 0
    this.tasks.forEach((task) => {
      if (task.status === 'uploading') {
        result += 1
      }
    })
    return result
  }

  private getActiveTaskCount() {
    let result = 0
    this.tasks.forEach((task) => {
      // conflict 计入活跃：冲突未处理前批次不应结束(避免过早刷新与误判完成)
      if (task.status === 'uploading' || task.status === 'waiting' || task.status === 'conflict') {
        result += 1
      }
    })
    return result
  }

  private resolveUploadPath(file: File, uploadBasePath?: string) {
    const customFile = file as UploadPathFile
    let uploadToPath = uploadBasePath || this.routerData.currentPath.value || '/'

    if (customFile.webkitRelativePath || customFile.dropUploadPath) {
      let pathStr = customFile.webkitRelativePath || customFile.dropUploadPath
      if (pathStr && !pathStr.startsWith('/')) {
        pathStr = '/' + pathStr
      }
      const pathList = (pathStr || '').split('/')
      pathList.forEach((item: string, index: number) => {
        const isFirstItem = index === 0
        const isLastItem = index === pathList.length - 1
        if (isFirstItem || isLastItem) {
          return
        }
        if (item) {
          uploadToPath += '/' + item
        }
      })
    }

    return removeDuplicateSeparator(uploadToPath)
  }

  private pauseWaitingTask(task: UploadTask) {
    if (task.status !== 'waiting') {
      return false
    }
    const queueIndex = this.pendingQueue.findIndex((item) => item.index === task.index)
    if (queueIndex !== -1) {
      this.pendingQueue.splice(queueIndex, 1)
      this.emitQueueSnapshot()
    }
    task.paused = true
    task.speed = '-'
    return true
  }

  private buildTusHeaders() {
    const token = getToken() || ''

    const headers: Record<string, string> = {
      'axios-request': 'true',
      'axios-from': this.globalConfigStore.serverAddress,
    }

    if (token) {
      headers[getTokenKey()] = token
    }

    return headers
  }

  private logUploadEvent(stage: string, payload?: unknown) {
    console.info(`[upload][${stage}]`, payload)
  }

  private logUploadError(stage: string, payload?: unknown, err?: unknown) {
    console.error(`[upload][${stage}]`, payload, err)
  }

  private isResumableUploadType(uploadType: UploadTransport) {
    const metadata = this.storageConfigStore.folderConfig.metadata || {}
    if (metadata.resumableUpload === false) {
      return false
    }
    return this.resumableUploadTypes.includes(uploadType)
  }

  private isDevEnv() {
    return this.globalConfigStore.zfileConfig?.env === 'dev'
  }
}

let uploadServiceInstance: UploadService | null = null

export function useUploadService() {
  if (!uploadServiceInstance) {
    uploadServiceInstance = new UploadService()
  }
  return uploadServiceInstance
}
