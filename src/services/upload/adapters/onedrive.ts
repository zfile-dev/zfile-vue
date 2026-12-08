import axios, { type AxiosError } from 'axios'
import { saveResumeSession, removeResumeSession, getResumeSession } from './onedriveSession'
import type { UploadAdapter } from '../types'
import useStorageConfigStore from '~/stores/storage-config'
import { promiseTimeout } from '@vueuse/core'
import { uploadEmptyFile } from './uploadEmptyFile'

const DEFAULT_ONEDRIVE_CHUNK_SIZE = 320 * 1024 * 32
const RETRY_DELAYS = [1000, 2000, 4000]

/** OneDrive 分片必须按 320 KiB 对齐。 */
const getOnedriveChunkSize = (): number => {
  const storageConfigStore = useStorageConfigStore()
  const configSize = Number(storageConfigStore.globalConfig.onedriveChunkSize)
  if (!configSize || configSize <= 0) {
    return DEFAULT_ONEDRIVE_CHUNK_SIZE
  }
  const unit = 320 * 1024
  const aligned = Math.floor(configSize / unit) * unit
  return aligned > 0 ? aligned : DEFAULT_ONEDRIVE_CHUNK_SIZE
}

const resolveNextStart = (ranges: string[] | undefined, fallback: number) => {
  if (Array.isArray(ranges) && ranges.length > 0) {
    const range = ranges[0]
    const [startStr] = range.split('-')
    const nextStart = Number(startStr)
    if (!Number.isNaN(nextStart) && nextStart >= 0) {
      return nextStart
    }
  }
  return fallback
}

const onedriveAdapter: UploadAdapter = (ctx) => {
  const uploadUrlFromOption = ctx.adapterOptions?.uploadUrl
  const originUploadUrl = typeof uploadUrlFromOption === 'string' ? uploadUrlFromOption : ''
  if (!originUploadUrl) {
    ctx.onError('OneDrive 上传配置缺失')
    return
  }

  if (ctx.file.size === 0) {
    // createUploadSession 不支持 0 字节文件。
    uploadEmptyFile(ctx)
    return
  }

  const cachedSession = getResumeSession({
    storageKey: ctx.storageKey,
    uploadPath: ctx.uploadPath,
    file: ctx.file,
    targetName: ctx.task.name,
    conflictStrategy: ctx.task.conflictStrategy,
  })

  let uploadUrl = cachedSession?.uploadUrl || originUploadUrl
  let start = cachedSession?.lastOffset || 0
  let cancelled = false
  let paused = false
  let running = false
  let sessionInvalid = false
  let currentController: AbortController | null = null
  let retryIndex = 0

  const logCtx = {
    taskId: ctx.task.index,
    name: ctx.file.name,
  }

  const isCancelledError = (err: unknown) => {
    if (axios.isCancel(err)) {
      return true
    }
    if (typeof err !== 'object' || err === null) {
      return false
    }
    const maybeErr = err as { code?: unknown; name?: unknown }
    return maybeErr.code === 'ERR_CANCELED' || maybeErr.name === 'CanceledError'
  }

  const updateProgress = (loaded: number) => {
    if (ctx.silent === true) {
      return
    }
    ctx.onProgress({
      loaded,
      total: ctx.file.size,
    })
  }

  const persistSession = (offset: number, expiration?: string) => {
    const expiredAt = expiration ? Date.parse(expiration) : null
    saveResumeSession({
      storageKey: ctx.storageKey,
      uploadPath: ctx.uploadPath,
      file: ctx.file,
      uploadUrl,
      lastOffset: offset,
      expiredAt,
      targetName: ctx.task.name,
      conflictStrategy: ctx.task.conflictStrategy,
    })
  }

  const cleanSession = () => {
    removeResumeSession({
      storageKey: ctx.storageKey,
      uploadPath: ctx.uploadPath,
      file: ctx.file,
      targetName: ctx.task.name,
      conflictStrategy: ctx.task.conflictStrategy,
    })
  }

  const fetchResumeOffset = async () => {
    try {
      const resp = await axios.get(uploadUrl, { withCredentials: false })
      const nextStart = resolveNextStart(resp.data?.nextExpectedRanges, start)
      const expiration = resp.data?.expirationDateTime
      persistSession(nextStart, expiration)
      ctx.logEvent('onedrive.session-status', {
        ...logCtx,
        nextStart,
        ranges: resp.data?.nextExpectedRanges,
      })
      return nextStart
    } catch (err) {
      const status = (err as AxiosError)?.response?.status
      if (status === 404 || status === 410 || status === 401 || status === 403) {
        sessionInvalid = true
        cleanSession()
      }
      ctx.logError('onedrive.session-status.error', logCtx, err)
      return null
    }
  }

  const uploadLoop = async () => {
    if (running) {
      return
    }
    running = true
    const chunkSize = getOnedriveChunkSize()
    const initStart = await fetchResumeOffset()
    if (initStart !== null) {
      start = initStart
    }
    if (sessionInvalid) {
      ctx.onError('上传会话已失效，请重新上传')
      running = false
      return
    }
    if (start > 0) {
      updateProgress(start)
    }

    while (start < ctx.file.size && !cancelled) {
      const end = Math.min(start + chunkSize, ctx.file.size)
      const chunk = ctx.file.slice(start, end)
      currentController = new AbortController()

      try {
        const response = await axios.put(uploadUrl, chunk, {
          timeout: 10000000,
          signal: currentController.signal,
          headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Range': `bytes ${start}-${end - 1}/${ctx.file.size}`,
          },
          withCredentials: false,
          onUploadProgress: (progressEvent) => {
            if (ctx.silent === true) {
              return
            }
            const realLoaded = (progressEvent.loaded || 0) + start
            updateProgress(realLoaded)
          },
        })

        if (response.status === 202) {
          retryIndex = 0
          start = resolveNextStart(response.data?.nextExpectedRanges, end)
          persistSession(start, response.data?.expirationDateTime)
          updateProgress(start)
          continue
        }

        if (response.status === 201 || response.status === 200) {
          ctx.logEvent('onedrive.success', logCtx)
          cleanSession()
          ctx.onSuccess()
          running = false
          return
        }

        ctx.logError('onedrive.unexpected', logCtx, response)
        ctx.onError(response)
        running = false
        return
      } catch (err) {
        if (isCancelledError(err)) {
          if (paused) {
            ctx.logEvent('onedrive.pause', { ...logCtx, offset: start })
            persistSession(start)
          } else {
            ctx.logEvent('onedrive.cancel', logCtx)
            cleanSession()
          }
          running = false
          return
        }

        const status = (err as AxiosError)?.response?.status
        if (status === 404 || status === 410 || status === 401 || status === 403) {
          cleanSession()
          ctx.onError('上传会话已失效，请重新上传')
          running = false
          return
        }

        const resumeOffset = await fetchResumeOffset()
        if (resumeOffset !== null) {
          start = resumeOffset
          updateProgress(start)
        }
        if (sessionInvalid) {
          ctx.onError('上传会话已失效，请重新上传')
          running = false
          return
        }

        const needRetry =
          status === 429 || status === 416 || (status !== undefined && status >= 500)
        if ((needRetry || resumeOffset !== null) && retryIndex < RETRY_DELAYS.length) {
          const delay = RETRY_DELAYS[retryIndex]
          retryIndex += 1
          await promiseTimeout(delay)
          continue
        }

        ctx.logError('onedrive.error', logCtx, err)
        ctx.onError(err)
        running = false
        return
      }
    }
    running = false
  }

  ctx.logEvent('onedrive.start', logCtx)
  uploadLoop().catch((err) => {
    ctx.logError('onedrive.fatal', logCtx, err)
    ctx.onError(err)
  })

  return {
    pause: () => {
      if (paused || cancelled) {
        return
      }
      paused = true
      currentController?.abort()
    },
    resume: () => {
      if (cancelled) {
        return
      }
      paused = false
      uploadLoop().catch((err) => {
        ctx.logError('onedrive.resume-error', logCtx, err)
        ctx.onError(err)
      })
    },
    cancel: () => {
      cancelled = true
      paused = false
      currentController?.abort()
    },
    dispose: () => {
      cancelled = true
      paused = false
      currentController?.abort()
    },
  }
}

export default onedriveAdapter
