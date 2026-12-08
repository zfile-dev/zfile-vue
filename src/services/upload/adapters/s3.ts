import axios, { type AxiosProgressEvent } from 'axios'
import type { UploadAdapter } from '../types'
import useGlobalConfigStore from '~/stores/global-config'
import useStorageConfigStore from '~/stores/storage-config'
import { removeDuplicateSeparator } from '~/utils'
import { getJsonStore } from './storage'

const DEFAULT_MIN_PART_SIZE = 5 * 1024 * 1024

const getS3ChunkSize = (): number => {
  const storageConfigStore = useStorageConfigStore()
  const configSize = Number(storageConfigStore.globalConfig.s3ChunkSize)
  if (!configSize || configSize < DEFAULT_MIN_PART_SIZE) {
    return DEFAULT_MIN_PART_SIZE
  }
  return configSize
}

type ResumeCache = {
  token: string
  uploadId: string
  key: string
  partSize: number
  // 毫秒时间戳
  expireAt?: number
  parts: Array<{ partNumber: number; etag: string }>
}

type SessionContext = {
  storageKey: string
  uploadPath: string
  file: File
  // 目标文件名(重命名后为最终名)，作为会话标识避免命中原名旧会话
  targetName: string
}

type Dict = Record<string, unknown>

type S3SingleUploadConfig = {
  mode: 's3-single'
  uploadUrl?: string
  url?: string
  headers: Record<string, string>
}

type S3MultipartUploadConfig = {
  mode: 's3-multipart'
  token: string
  uploadId: string
  key: string
  partSize?: number
  expireAt?: number | string
}

type S3UploadConfig = S3SingleUploadConfig | S3MultipartUploadConfig

type AjaxEnvelope = {
  data?: unknown
  code?: number
  msg?: unknown
}

type S3PartItem = {
  partNumber: number
  etag: string
}

const isDict = (value: unknown): value is Dict => {
  return typeof value === 'object' && value !== null
}

const isSignedUploadHeaders = (value: unknown): value is Record<string, string> => {
  return (
    isDict(value) &&
    Object.values(value).every((v) => typeof v === 'string') &&
    Object.entries(value).some(
      ([name, headerValue]) =>
        name.toLowerCase() === 'content-type' &&
        typeof headerValue === 'string' &&
        headerValue.trim()
    )
  )
}

const parseUploadConfig = (raw: unknown): S3UploadConfig | null => {
  if (!raw) {
    return null
  }

  let parsed = raw
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw)
    } catch (_) {
      return null
    }
  }

  if (!isDict(parsed) || typeof parsed.mode !== 'string') {
    return null
  }

  if (parsed.mode === 's3-single') {
    const uploadUrl = typeof parsed.uploadUrl === 'string' ? parsed.uploadUrl : undefined
    const url = typeof parsed.url === 'string' ? parsed.url : undefined
    if (!isSignedUploadHeaders(parsed.headers)) {
      return null
    }
    const headers = parsed.headers
    return {
      mode: 's3-single',
      uploadUrl,
      url,
      headers,
    }
  }

  if (parsed.mode === 's3-multipart') {
    const token = typeof parsed.token === 'string' ? parsed.token : ''
    const uploadId = typeof parsed.uploadId === 'string' ? parsed.uploadId : ''
    const key = typeof parsed.key === 'string' ? parsed.key : ''
    if (!token || !uploadId || !key) {
      return null
    }
    const partSize =
      parsed.partSize === undefined ? undefined : Number(parsed.partSize) || undefined
    const expireAt =
      typeof parsed.expireAt === 'number' || typeof parsed.expireAt === 'string'
        ? parsed.expireAt
        : undefined
    return {
      mode: 's3-multipart',
      token,
      uploadId,
      key,
      partSize,
      expireAt,
    }
  }

  return null
}

const buildSessionKey = (ctx: SessionContext) =>
  `s3-resume:${ctx.storageKey}:${ctx.uploadPath}:${ctx.targetName}:${ctx.file.size}:${ctx.file.lastModified}`

const CACHE_KEY = 'zfile-s3-resume-sessions'

type SessionMap = Record<string, ResumeCache>

const sessionStore = getJsonStore<SessionMap>(CACHE_KEY, {})

const readAll = (): SessionMap => {
  return sessionStore.get()
}

const writeAll = (data: SessionMap) => {
  sessionStore.set(data)
}

const loadSession = (ctx: SessionContext): ResumeCache | null => {
  const key = buildSessionKey(ctx)
  const all = readAll()
  return all[key] || null
}

const saveSession = (ctx: SessionContext, cache: ResumeCache) => {
  const key = buildSessionKey(ctx)
  const all = readAll()
  all[key] = cache
  writeAll(all)
}

const clearSession = (ctx: SessionContext) => {
  const key = buildSessionKey(ctx)
  const all = readAll()
  if (all[key]) {
    delete all[key]
    writeAll(all)
  }
}

const unwrapAjaxJson = (resp: unknown): unknown => {
  const data = isDict(resp) && 'data' in resp ? resp.data : resp
  if (isDict(data) && 'data' in data && ('code' in data || 'msg' in data)) {
    return (data as AjaxEnvelope).data
  }
  return data
}

const isSessionInvalidError = (err: unknown) => {
  if (!isDict(err)) {
    return false
  }
  const response = isDict(err.response) ? err.response : null
  const responseData = response && isDict(response.data) ? response.data : null
  const responseMsg = responseData && typeof responseData.msg === 'string' ? responseData.msg : ''
  const message = typeof err.message === 'string' ? err.message : ''
  const msg = responseMsg || message
  return typeof msg === 'string' && msg.includes('上传会话已失效')
}

const buildApiUrl = (path: string) => {
  const globalConfigStore = useGlobalConfigStore()
  const base = globalConfigStore.serverAddress || window.location.origin
  return removeDuplicateSeparator(`${base}/${path.replace(/^\//, '')}`)
}

const validateCachedSession = async (cached: ResumeCache): Promise<boolean> => {
  try {
    const resp = await axios.post(
      buildApiUrl('/api/file/operator/upload/s3/multipart/list-parts'),
      { token: cached.token },
      { withCredentials: false }
    )
    const data = resp?.data
    if (data && (data.code === 0 || data.code === 200 || Array.isArray(data.data))) {
      return true
    }
    return false
  } catch (_e) {
    return false
  }
}

const isExpired = (expireAtMs?: number) => {
  if (!expireAtMs) return false
  return Date.now() > expireAtMs - 2000
}

const calcUploadedBytes = (
  parts: Array<{ partNumber: number; etag: string }>,
  fileSize: number,
  partSize: number
) => {
  let total = 0
  parts.forEach((item) => {
    const start = (item.partNumber - 1) * partSize
    const end = Math.min(start + partSize, fileSize)
    total += Math.max(end - start, 0)
  })
  return Math.min(total, fileSize)
}

const s3Adapter: UploadAdapter = (ctx) => {
  const config = parseUploadConfig(ctx.adapterOptions?.uploadConfig)
  if (!config) {
    ctx.onError('S3 上传配置缺失或无效')
    return
  }

  const sessionCtx: SessionContext = {
    storageKey: ctx.storageKey,
    uploadPath: ctx.uploadPath,
    file: ctx.file,
    targetName: ctx.task.name,
  }

  const singleUpload = async (singleConfig: S3SingleUploadConfig) => {
    const uploadUrl = singleConfig.uploadUrl || singleConfig.url
    if (!uploadUrl) {
      ctx.onError('S3 上传配置缺失或无效')
      return
    }

    let controller: AbortController | null = new AbortController()
    const doUpload = async () => {
      try {
        await axios.put(uploadUrl, ctx.file, {
          signal: controller?.signal,
          withCredentials: false,
          headers: singleConfig.headers,
          onUploadProgress: (evt: AxiosProgressEvent) => {
            const loaded = Math.min(evt.loaded || 0, ctx.file.size)
            ctx.onProgress({
              loaded,
              total: ctx.file.size,
            })
          },
        })
        ctx.onProgress({ loaded: ctx.file.size, total: ctx.file.size })
        ctx.onSuccess()
      } catch (err: unknown) {
        if (axios.isCancel(err)) {
          return
        }
        ctx.logError('s3.single.error', { taskId: ctx.task.index, name: ctx.file.name }, err)
        ctx.onError(err)
      }
    }

    void doUpload()

    return {
      cancel: () => {
        if (controller) {
          controller.abort()
        }
      },
      dispose: () => {
        controller = null
      },
    }
  }

  if (config.mode === 's3-single') {
    return singleUpload(config)
  }

  const multipartConfig = config

  const cached = loadSession(sessionCtx)
  let activeToken = multipartConfig.token
  let activeUploadId = multipartConfig.uploadId
  let activeKey = multipartConfig.key
  const configuredPartSize = getS3ChunkSize()
  let activePartSize = Math.max(
    Number(multipartConfig.partSize) || configuredPartSize,
    DEFAULT_MIN_PART_SIZE
  )
  let activeExpireAtMs = multipartConfig.expireAt ? Number(multipartConfig.expireAt) : undefined
  let useCachedSession = false
  let newSessionToken = multipartConfig.token

  const initSession = async (): Promise<void> => {
    if (cached && !isExpired(cached.expireAt)) {
      const isValid = await validateCachedSession(cached)
      if (isValid) {
        ctx.logEvent('s3.resume.using-cached-session', {
          taskId: ctx.task.index,
          name: ctx.file.name,
          cachedUploadId: cached.uploadId,
          newUploadId: multipartConfig.uploadId,
        })
        activeToken = cached.token
        activeUploadId = cached.uploadId
        activeKey = cached.key
        activePartSize = cached.partSize
        activeExpireAtMs = cached.expireAt
        useCachedSession = true

        try {
          await axios.post(
            buildApiUrl('/api/file/operator/upload/s3/multipart/abort'),
            { token: newSessionToken },
            { withCredentials: false }
          )
          ctx.logEvent('s3.resume.aborted-new-session', {
            taskId: ctx.task.index,
            newUploadId: multipartConfig.uploadId,
          })
        } catch (e) {
          // 旧会话仍可用，新建会话的回收失败不应中断续传。
        }
      } else {
        clearSession(sessionCtx)
      }
    }
  }

  let currentPart = 1
  let isPaused = false
  let isCancelled = false
  let isCompleted = false
  let controller: AbortController | null = null

  const resumeWaiters: Array<() => void> = []

  const waitIfPaused = async () => {
    while (isPaused && !isCancelled) {
      await new Promise<void>((resolve) => {
        resumeWaiters.push(resolve)
      })
    }
  }

  const resolveWaiters = () => {
    while (resumeWaiters.length) {
      const fn = resumeWaiters.shift()
      fn && fn()
    }
  }

  const persistParts = (parts: S3PartItem[]) => {
    saveSession(sessionCtx, {
      token: activeToken,
      uploadId: activeUploadId,
      key: activeKey,
      partSize: activePartSize,
      expireAt: activeExpireAtMs,
      parts,
    })
  }

  const loadParts = async (): Promise<S3PartItem[]> => {
    if (useCachedSession && cached) {
      return cached.parts || []
    }
    try {
      const resp = await axios.post(
        buildApiUrl('/api/file/operator/upload/s3/multipart/list-parts'),
        { token: activeToken },
        { withCredentials: false }
      )
      const parts = unwrapAjaxJson(resp)
      if (Array.isArray(parts)) {
        return parts
          .map((p) => {
            const partPayload = isDict(p) ? p : {}
            const partNumber = Number(
              partPayload.partNumber ?? partPayload.PartNumber ?? partPayload.part_number
            )
            const etagRaw = partPayload.eTag ?? partPayload.etag ?? partPayload.ETag
            const etag = typeof etagRaw === 'string' ? etagRaw : ''
            return { partNumber, etag }
          })
          .filter((p) => p.partNumber > 0 && p.etag)
      }
    } catch (_e) {
      // 查询失败忽略，按无缓存处理
    }
    return []
  }

  const signPart = async (partNumber: number, contentLength: number) => {
    const resp = await axios.post(
      buildApiUrl('/api/file/operator/upload/s3/multipart/sign-part'),
      {
        token: activeToken,
        partNumber,
        contentLength,
      },
      { withCredentials: false }
    )
    const data = unwrapAjaxJson(resp)
    const url = isDict(data) && typeof data.url === 'string' ? data.url : ''
    if (!url) {
      throw new Error('获取分片签名失败')
    }
    if (!isDict(data) || !isSignedUploadHeaders(data.headers)) {
      throw new Error('S3 分片签名请求头缺失或无效')
    }
    return { url, headers: data.headers }
  }

  const completeUpload = async (parts: S3PartItem[]) => {
    await axios.post(
      buildApiUrl('/api/file/operator/upload/s3/multipart/complete'),
      {
        token: activeToken,
        parts: parts.map((p) => ({ partNumber: p.partNumber, etag: p.etag })),
      },
      { withCredentials: false }
    )
  }

  const abortUpload = async () => {
    try {
      await axios.post(
        buildApiUrl('/api/file/operator/upload/s3/multipart/abort'),
        { token: activeToken },
        { withCredentials: false }
      )
    } catch (_e) {
      /* 远端中止失败时仍允许结束本地任务。 */
    }
  }

  const shouldStopForExpire = () => {
    if (isExpired(activeExpireAtMs)) {
      clearSession(sessionCtx)
      ctx.onError('上传会话已失效，请重新上传')
      return true
    }
    return false
  }

  const uploadLoop = async () => {
    if (shouldStopForExpire()) {
      return
    }

    let finishedParts = await loadParts()
    finishedParts.sort((a, b) => a.partNumber - b.partNumber)
    const currentPartSize = activePartSize
    const currentTotalParts = Math.max(Math.ceil(ctx.file.size / currentPartSize), 1)
    const uploadedBytes = calcUploadedBytes(finishedParts, ctx.file.size, currentPartSize)
    if (uploadedBytes > 0) {
      ctx.onProgress({ loaded: uploadedBytes, total: ctx.file.size })
    }

    const uploadedPartNumbers = new Set(finishedParts.map((p) => p.partNumber))
    for (currentPart = 1; currentPart <= currentTotalParts && !isCancelled; currentPart++) {
      if (uploadedPartNumbers.has(currentPart)) {
        continue
      }

      await waitIfPaused()
      if (isCancelled) {
        return
      }

      const start = (currentPart - 1) * currentPartSize
      const end = Math.min(start + currentPartSize, ctx.file.size)
      const chunk = ctx.file.slice(start, end)

      const { url, headers } = await signPart(currentPart, chunk.size)

      controller = new AbortController()

      try {
        const resp = await axios.put(url, chunk, {
          signal: controller.signal,
          withCredentials: false,
          headers,
          onUploadProgress: (evt: AxiosProgressEvent) => {
            const loaded = start + Math.min(evt.loaded || 0, chunk.size)
            ctx.onProgress({
              loaded,
              total: ctx.file.size,
            })
          },
        })
        const etag = resp.headers?.etag || resp.headers?.ETag
        if (!etag) {
          throw new Error('未获取到分片 ETag')
        }
        finishedParts.push({ partNumber: currentPart, etag })
        finishedParts.sort((a, b) => a.partNumber - b.partNumber)
        persistParts(finishedParts)
        ctx.onProgress({
          loaded: calcUploadedBytes(finishedParts, ctx.file.size, currentPartSize),
          total: ctx.file.size,
        })
      } catch (err: unknown) {
        if (axios.isCancel(err)) {
          return
        }
        if (shouldStopForExpire()) {
          return
        }
        if (isSessionInvalidError(err)) {
          clearSession(sessionCtx)
          ctx.onError('上传会话已失效，请重新上传')
          return
        }
        ctx.logError(
          's3.error',
          { taskId: ctx.task.index, name: ctx.file.name, part: currentPart },
          err
        )
        ctx.onError(err)
        return
      }
    }

    if (isCancelled) {
      return
    }

    try {
      await completeUpload(finishedParts)
      clearSession(sessionCtx)
      isCompleted = true
      ctx.onSuccess()
    } catch (err: unknown) {
      if (shouldStopForExpire()) {
        return
      }
      if (isSessionInvalidError(err)) {
        clearSession(sessionCtx)
        ctx.onError('上传会话已失效，请重新上传')
        return
      }
      // 完成失败也清除缓存避免阻塞后续重新上传
      clearSession(sessionCtx)
      ctx.logError('s3.complete.error', { taskId: ctx.task.index, name: ctx.file.name }, err)
      ctx.onError(err)
    }
  }

  initSession()
    .then(() => {
      uploadLoop().catch((err) => {
        if (shouldStopForExpire()) {
          return
        }
        ctx.logError('s3.fatal', { taskId: ctx.task.index, name: ctx.file.name }, err)
        ctx.onError(err)
      })
    })
    .catch((err) => {
      ctx.logError('s3.init.error', { taskId: ctx.task.index, name: ctx.file.name }, err)
      uploadLoop().catch((err2) => {
        ctx.logError('s3.fatal', { taskId: ctx.task.index, name: ctx.file.name }, err2)
        ctx.onError(err2)
      })
    })

  return {
    pause: () => {
      if (isCompleted || isCancelled) return
      isPaused = true
      controller?.abort()
    },
    resume: () => {
      if (isCompleted || isCancelled) return
      if (!isPaused) return
      isPaused = false
      resolveWaiters()
      uploadLoop().catch((err) => {
        ctx.logError('s3.resume.error', { taskId: ctx.task.index, name: ctx.file.name }, err)
        ctx.onError(err)
      })
    },
    cancel: () => {
      if (isCompleted) return
      isCancelled = true
      controller?.abort()
      resolveWaiters()
      clearSession(sessionCtx)
      void abortUpload()
    },
    dispose: () => {
      isCancelled = true
      controller?.abort()
      resolveWaiters()
    },
  }
}

export default s3Adapter
