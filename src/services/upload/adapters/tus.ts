import Uppy from '@uppy/core'
import Tus from '@uppy/tus'
import { isAxiosError, isCancel } from 'axios'
import type { UploadAdapter } from '../types'
import { promiseTimeout } from '@vueuse/core'
import { completeTusUploadReq } from '~/api/home/file-operator'
import { uploadEmptyFile } from './uploadEmptyFile'

interface TusAdapterOptions {
  endpoint: string
  chunkSize?: number
  retryDelays?: number[]
  headers: Record<string, string>
}

type TusProgress = {
  bytesTotal?: number
  bytesUploaded?: number
}

const isTusProgress = (value: unknown): value is TusProgress => {
  return typeof value === 'object' && value !== null
}

const DEFAULT_TUS_CHUNK_SIZE = 40 * 1024 * 1024
const DEFAULT_TUS_RETRY_DELAYS = [0, 2000, 10000, 20000]
const COMPLETION_RETRY_STATUSES = [502, 503, 504]

const isRetryableCompletionError = (err: unknown) => {
  if (!isAxiosError(err) || isCancel(err)) {
    return false
  }
  return !err.response || COMPLETION_RETRY_STATUSES.includes(err.response.status)
}

const tusAdapter: UploadAdapter = (ctx) => {
  const options = (ctx.adapterOptions || {}) as unknown as TusAdapterOptions
  if (ctx.file.size === 0) {
    // tus-java-server 将 0 字节视为长度未知且不会完成。
    uploadEmptyFile(ctx)
    return
  }

  const uppy = new Uppy({
    autoProceed: false,
    allowMultipleUploadBatches: false,
  })

  const resolvedMeta = {
    storageKey: ctx.storageKey,
    path: ctx.uploadPath,
    // 用 task.name 而非 file.name：重命名策略下最终名已落在 task.name 上
    filename: ctx.task.name,
    conflictStrategy: ctx.task.conflictStrategy || 'overwrite',
    completion: 'request',
  }

  uppy.setMeta(resolvedMeta)

  const resolvedChunkSize =
    Number.isFinite(options.chunkSize) && options.chunkSize! > 0
      ? options.chunkSize!
      : DEFAULT_TUS_CHUNK_SIZE
  const resolvedRetryDelays =
    Array.isArray(options.retryDelays) && options.retryDelays.length > 0
      ? options.retryDelays
      : DEFAULT_TUS_RETRY_DELAYS

  let uploadErrorResponse: { status: number; data: string } | undefined

  uppy.use(Tus, {
    endpoint: options.endpoint,
    chunkSize: resolvedChunkSize,
    headers: options.headers,
    onBeforeRequest: () => {
      uploadErrorResponse = undefined
    },
    onAfterResponse: (_request, response) => {
      const status = response.getStatus()
      if (status === 413) {
        uploadErrorResponse = { status, data: response.getBody() }
      }
    },
    removeFingerprintOnSuccess: true,
    // TUS 续传的 PATCH 不重发元数据，因此不同冲突策略必须使用不同指纹。
    fingerprint: async () =>
      [
        'tus-br',
        ctx.task.name,
        ctx.file.type,
        ctx.file.size,
        ctx.file.lastModified,
        options.endpoint,
        ctx.task.conflictStrategy || 'overwrite',
      ].join('-'),
    retryDelays: resolvedRetryDelays,
    allowedMetaFields: ['storageKey', 'path', 'filename', 'conflictStrategy', 'completion'],
    metadata: resolvedMeta,
  })

  const logCtx = {
    taskId: ctx.task.index,
    name: ctx.file.name,
  }

  const canLogProgress = () => {
    if (ctx.silent === true) {
      return false
    }
    if (import.meta.env.DEV) {
      return true
    }
    try {
      return window?.localStorage?.getItem('zfile-upload-debug') === '1'
    } catch (_) {
      return false
    }
  }

  let lastProgressLogAt = 0
  const PROGRESS_LOG_INTERVAL = 1000

  let terminalState: 'active' | 'completing' | 'cancelled' | 'completed' = 'active'
  let released = false
  const completionAbort = new AbortController()

  const releaseUppyListeners = () => {
    if (released) {
      return
    }
    released = true
    uppy.off('upload-progress', handleUploadProgress)
    uppy.off('upload-success', handleUploadSuccess)
    uppy.off('upload-error', handleUploadError)
    uppy.off('upload-pause', handleUploadPause)
  }

  const handleUploadProgress = (uppyFile: unknown, progress: unknown) => {
    if (terminalState !== 'active') {
      return
    }
    const progressPayload = isTusProgress(progress) ? progress : {}
    const uppyFilePayload =
      typeof uppyFile === 'object' && uppyFile !== null ? (uppyFile as { size?: number }) : {}
    const total = progressPayload.bytesTotal ?? uppyFilePayload.size ?? ctx.file.size ?? 0
    const loaded = progressPayload.bytesUploaded ?? 0
    ctx.onProgress({
      loaded,
      total: total > 0 ? total : ctx.file.size || 1,
    })
    if (canLogProgress()) {
      const now = Date.now()
      if (now - lastProgressLogAt >= PROGRESS_LOG_INTERVAL || loaded >= total) {
        lastProgressLogAt = now
        ctx.logEvent('tus.progress', {
          ...logCtx,
          loaded,
          total,
        })
      }
    }
  }

  const requestCompletion = async (uploadUrl: string) => {
    for (let attempt = 0; ; attempt++) {
      try {
        return await completeTusUploadReq(uploadUrl, {
          showDefaultMsg: false,
          signal: completionAbort.signal,
        })
      } catch (err) {
        if (attempt >= resolvedRetryDelays.length || !isRetryableCompletionError(err)) {
          throw err
        }
        ctx.logEvent('tus.completion.retry', { ...logCtx, attempt: attempt + 1 })
        await promiseTimeout(resolvedRetryDelays[attempt])
      }
    }
  }

  const handleUploadSuccess = (_uppyFile: unknown, response: { uploadURL?: string }) => {
    if (terminalState !== 'active') {
      return
    }
    terminalState = 'completing'
    if (!response.uploadURL) {
      ctx.onError('上传失败：未取得上传会话地址')
      return
    }
    ctx.logEvent('tus.uploaded', logCtx)
    requestCompletion(response.uploadURL)
      .then(() => {
        if (completionAbort.signal.aborted) {
          return
        }
        terminalState = 'completed'
        ctx.logEvent('tus.success', logCtx)
        ctx.onSuccess()
      })
      .catch((err: unknown) => {
        if (completionAbort.signal.aborted) {
          return
        }
        ctx.logError('tus.completion-error', logCtx, err)
        ctx.onError(err)
      })
  }

  const handleUploadError = (_uppyFile: unknown, error: unknown, response: unknown) => {
    if (terminalState === 'cancelled') {
      return
    }
    const responsePayload =
      typeof response === 'object' && response !== null
        ? (response as { status?: number; statusText?: string; body?: unknown })
        : null
    const formattedError = uploadErrorResponse
      ? { response: uploadErrorResponse }
      : response
        ? {
            response: {
              status: responsePayload?.status,
              statusText: responsePayload?.statusText,
              data: responsePayload?.body,
            },
          }
        : error
    ctx.logError('tus.error', logCtx, error)
    ctx.onError(formattedError)
  }

  const handleUploadPause = (_uppyFile: unknown, isPaused: boolean) => {
    if (terminalState !== 'active') {
      return
    }
    ctx.logEvent('tus.pause', {
      ...logCtx,
      isPaused,
    })
  }

  uppy.on('upload-progress', handleUploadProgress)
  uppy.on('upload-success', handleUploadSuccess)
  uppy.on('upload-error', handleUploadError)
  uppy.on('upload-pause', handleUploadPause)

  const fileId = uppy.addFile({
    name: ctx.task.name,
    type: ctx.file.type,
    data: ctx.file,
    meta: {
      ...resolvedMeta,
      storageKey: ctx.storageKey,
    },
  })

  uppy.upload().catch((err: unknown) => {
    ctx.logError('tus.start-error', logCtx, err)
    ctx.onError(err)
  })

  return {
    pause: () => {
      if (terminalState !== 'active') {
        return
      }
      const toggleResult = uppy.pauseResume(fileId)
      if (toggleResult === undefined) {
        ctx.logEvent('tus.pause.unsupported', logCtx)
      }
    },
    resume: () => {
      if (terminalState !== 'active') {
        return
      }
      const fileState = uppy.getFile(fileId)
      if (fileState?.isPaused) {
        uppy.pauseResume(fileId)
      } else {
        uppy.retryAll?.()
      }
    },
    cancel: () => {
      if (terminalState === 'cancelled') {
        return
      }
      terminalState = 'cancelled'
      releaseUppyListeners()
      completionAbort.abort()
      try {
        uppy.cancelAll()
      } catch (err) {
        ctx.logError('tus.cancel-error', logCtx, err)
      }
    },
    complete: () => {
      terminalState = 'completed'
      releaseUppyListeners()
    },
    dispose: () => {
      releaseUppyListeners()
      completionAbort.abort()
    },
  }
}

export default tusAdapter
