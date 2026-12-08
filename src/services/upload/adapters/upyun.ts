// online docs: https://docs.upyun.com/api/rest_api/#_2
import axios, { type AxiosProgressEvent } from 'axios'
import type { UploadAdapter } from '../types'
import { getJsonStore } from './storage'
import { removeDuplicateSeparator } from '~/utils'
import useStorageConfigStore from '~/stores/storage-config'

const DEFAULT_CHUNK_SIZE = 1024 * 1024 * 5

type UpyunUploadConfig = {
  endpoint: string
  uriPrefix: string
  token: string
  expireAt: number
  operator: string
}

const getUpyunChunkSize = (): number => {
  const storageConfigStore = useStorageConfigStore()
  const configSize = Number(storageConfigStore.globalConfig.upyunChunkSize)
  if (!configSize || configSize <= 0) {
    return DEFAULT_CHUNK_SIZE
  }
  return configSize
}

const resolveUpyunUploadConfig = (raw: unknown): UpyunUploadConfig | null => {
  if (!raw || typeof raw !== 'object') {
    return null
  }

  const config = raw as Record<string, unknown>
  const endpoint = typeof config.endpoint === 'string' ? config.endpoint : ''
  const uriPrefix = typeof config.uriPrefix === 'string' ? config.uriPrefix : ''
  const token = typeof config.token === 'string' ? config.token : ''
  const operator = typeof config.operator === 'string' ? config.operator : ''
  const expireAtNum = Number(config.expireAt)
  const expireAt = Number.isFinite(expireAtNum) ? expireAtNum : 0

  if (!endpoint || !uriPrefix || !token || !operator || expireAt <= 0) {
    return null
  }

  return {
    endpoint,
    uriPrefix,
    token,
    expireAt,
    operator,
  }
}

const upyunAdapter: UploadAdapter = (ctx) => {
  const rawUploadConfig = ctx.adapterOptions?.uploadConfig
  let parsedUploadConfig = rawUploadConfig
  if (typeof rawUploadConfig === 'string') {
    try {
      parsedUploadConfig = JSON.parse(rawUploadConfig)
    } catch (_) {
      ctx.onError('又拍云上传配置解析失败')
      return
    }
  }

  const config = resolveUpyunUploadConfig(parsedUploadConfig)
  if (!config) {
    ctx.onError('又拍云上传配置缺失必要字段')
    return
  }

  const nowSec = Math.floor(Date.now() / 1000)
  if (config.expireAt <= nowSec) {
    ctx.onError('又拍云上传凭证已过期，请重新获取')
    return
  }

  const uriPrefix = config.uriPrefix
  const uploadUrl = removeDuplicateSeparator(`${config.endpoint}/${uriPrefix}`)
  const mimeType = ctx.file.type || 'application/octet-stream'
  const remotePath = uriPrefix
  const chunkSize = getUpyunChunkSize()

  const persisted = loadSession(uriPrefix, ctx.file.size)
  if (persisted?.multiUuid && persisted.nextPartId >= 0) {
    ctx.logEvent('upyun.session.restore', {
      uuid: persisted.multiUuid,
      nextPartId: persisted.nextPartId,
    })
  }

  let currentController: AbortController | null = null
  let isCancelled = false
  let isPaused = false
  let isCompleted = false
  let multiUuid = persisted?.multiUuid || ''
  let nextPartId = persisted?.nextPartId ?? 0
  let uploadedBytes = nextPartId > 0 ? Math.min(ctx.file.size, nextPartId * chunkSize) : 0
  const resumeResolvers: Array<() => void> = []

  const waitIfPaused = async () => {
    while (isPaused && !isCancelled) {
      await new Promise<void>((resolve) => {
        resumeResolvers.push(resolve)
      })
    }
  }

  const resolvePauseWaiters = () => {
    while (resumeResolvers.length) {
      const resolver = resumeResolvers.shift()
      resolver && resolver()
    }
  }

  const sendRequest = async ({
    data,
    stage,
    partId,
    extraHeaders,
    onUploadProgress,
  }: {
    data: unknown
    stage: 'initiate' | 'upload' | 'complete'
    partId?: number
    extraHeaders?: Record<string, string>
    onUploadProgress?: (_evt: AxiosProgressEvent) => void
  }) => {
    await waitIfPaused()
    const headers: Record<string, string> = {
      'Content-Type': 'application/octet-stream',
      'x-upyun-multi-stage': stage,
      Authorization: buildAuthorizationHeader(config.operator, config.token),
      'X-Upyun-Uri-Prefix': uriPrefix,
      'X-Upyun-Expire': String(config.expireAt),
    }
    if (stage === 'initiate') {
      headers['x-upyun-multi-length'] = String(ctx.file.size)
      headers['x-upyun-multi-type'] = mimeType
      headers['x-upyun-multi-part-size'] = String(chunkSize)
    } else {
      headers['x-upyun-multi-uuid'] = multiUuid
      if (stage === 'upload' && typeof partId === 'number') {
        headers['x-upyun-part-id'] = String(partId)
      }
    }
    if (extraHeaders) {
      Object.assign(headers, extraHeaders)
    }

    while (true) {
      if (isCancelled) {
        throw new Error('cancelled')
      }
      try {
        currentController = new AbortController()
        return await axios.put(uploadUrl, data, {
          headers,
          signal: currentController.signal,
          withCredentials: false,
          onUploadProgress,
        })
      } catch (err) {
        if (isCancelled) {
          throw err
        }
        if (isPaused && axios.isCancel(err)) {
          await waitIfPaused()
          continue
        }
        throw err
      }
    }
  }

  const runUpload = async () => {
    try {
      if (!multiUuid) {
        ctx.logEvent('upyun.initiate', {
          path: remotePath,
          size: ctx.file.size,
        })
        const initResponse = await sendRequest({
          data: '',
          stage: 'initiate',
        })
        multiUuid =
          initResponse.headers['x-upyun-multi-uuid'] ||
          initResponse.headers['X-Upyun-Multi-Uuid'] ||
          ''
        const nextIdHeader =
          initResponse.headers['x-upyun-next-part-id'] ||
          initResponse.headers['X-Upyun-Next-Part-Id']
        nextPartId = Number(nextIdHeader ?? '0')
        if (!multiUuid) {
          ctx.onError('又拍云未返回上传任务标识')
          return
        }
        saveSession(uriPrefix, ctx.file.size, { multiUuid, nextPartId })
      } else {
        ctx.logEvent('upyun.resume', { uuid: multiUuid, nextPartId })
        ctx.onProgress({ loaded: uploadedBytes, total: ctx.file.size })
      }

      while (!isCancelled && nextPartId !== -1) {
        await waitIfPaused()
        const chunkStart = nextPartId * chunkSize
        const chunkEnd = Math.min(ctx.file.size, chunkStart + chunkSize)
        const chunk = ctx.file.slice(chunkStart, chunkEnd)
        const partId = nextPartId
        ctx.logEvent('upyun.chunk.start', { uuid: multiUuid, partId })

        const uploadResponse = await sendRequest({
          data: chunk,
          stage: 'upload',
          partId,
          onUploadProgress: (evt) => {
            if (typeof evt.loaded === 'number') {
              const loaded = chunkStart + evt.loaded
              ctx.onProgress({
                loaded: Math.min(loaded, ctx.file.size),
                total: ctx.file.size,
              })
            }
          },
        })

        const nextId =
          uploadResponse.headers['x-upyun-next-part-id'] ||
          uploadResponse.headers['X-Upyun-Next-Part-Id']
        nextPartId = Number(nextId ?? '-1')
        uploadedBytes = chunkEnd
        saveSession(uriPrefix, ctx.file.size, { multiUuid, nextPartId })
        ctx.onProgress({
          loaded: uploadedBytes,
          total: ctx.file.size,
        })
        ctx.logEvent('upyun.chunk.finish', {
          uuid: multiUuid,
          partId,
          nextPartId,
        })
      }

      if (isCancelled) {
        return
      }

      ctx.logEvent('upyun.complete.start', { uuid: multiUuid })
      await sendRequest({
        data: '',
        stage: 'complete',
      })
      isCompleted = true
      clearSession(uriPrefix, ctx.file.size)
      ctx.logEvent('upyun.complete.success', { uuid: multiUuid })
      ctx.onSuccess()
    } catch (err: unknown) {
      if (isCancelled) {
        return
      }
      if (isPaused && axios.isCancel(err)) {
        ctx.logEvent('upyun.paused', { uuid: multiUuid })
        return
      }
      ctx.logError('upyun.error', { uuid: multiUuid }, err)
      ctx.onError(err)
    }
  }

  void runUpload()

  return {
    pause: () => {
      if (isCompleted || isCancelled) {
        return
      }
      if (!isPaused) {
        isPaused = true
        currentController?.abort()
      }
    },
    resume: () => {
      if (isCompleted || isCancelled) {
        return
      }
      if (isPaused) {
        isPaused = false
        resolvePauseWaiters()
      }
    },
    cancel: () => {
      if (isCancelled) {
        return
      }
      isCancelled = true
      currentController?.abort()
      resolvePauseWaiters()
      clearSession(uriPrefix, ctx.file.size)
    },
    dispose: () => {
      isCancelled = true
      currentController?.abort()
      resolvePauseWaiters()
      clearSession(uriPrefix, ctx.file.size)
    },
  }
}

const buildAuthorizationHeader = (operator: string, token: string) => `UPYUN ${operator}:${token}`

const buildSessionKey = (uriPrefix: string, size: number) => `upyun-resume:${uriPrefix}:${size}`

const CACHE_KEY = 'zfile-upyun-resume-sessions'

type ResumeSession = { multiUuid: string; nextPartId: number }
type SessionMap = Record<string, ResumeSession>

const sessionStore = getJsonStore<SessionMap>(CACHE_KEY, {})

const readAll = (): SessionMap => {
  return sessionStore.get()
}

const writeAll = (data: SessionMap) => {
  sessionStore.set(data)
}

const loadSession = (uriPrefix: string, size: number): ResumeSession | null => {
  const key = buildSessionKey(uriPrefix, size)
  const all = readAll()
  return all[key] || null
}

const saveSession = (uriPrefix: string, size: number, payload: ResumeSession) => {
  const key = buildSessionKey(uriPrefix, size)
  const all = readAll()
  all[key] = payload
  writeAll(all)
}

const clearSession = (uriPrefix: string, size: number) => {
  const key = buildSessionKey(uriPrefix, size)
  const all = readAll()
  if (all[key]) {
    delete all[key]
    writeAll(all)
  }
}

export default upyunAdapter
