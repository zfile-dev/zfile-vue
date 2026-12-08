import { getJsonStore } from './storage'

const CACHE_KEY = 'zfile-onedrive-sessions'
// 服务端未提供到期时间时，本地续传缓存按 24 小时过期。
const DEFAULT_EXPIRE_MS = 24 * 60 * 60 * 1000
const SAFETY_BUFFER_MS = 5000 // 提前 5 秒判定过期，避免边界请求失败

type SessionMap = Record<
  string,
  {
    uploadUrl: string
    expiredAt: number
    lastOffset: number
  }
>

const sessionStore = getJsonStore<SessionMap>(CACHE_KEY, {})

const readAll = (): SessionMap => {
  return sessionStore.get()
}

const writeAll = (data: SessionMap) => {
  sessionStore.set(data)
}

const buildKey = (
  storageKey: string,
  uploadPath: string,
  name: string,
  size: number,
  lastModified?: number,
  conflictStrategy?: string
) => {
  const lm = lastModified || 0
  // 冲突策略必须计入会话键，以免改选覆盖后沿用先前会失败的会话。
  const strategy = conflictStrategy || 'overwrite'
  return `${storageKey}|${uploadPath}|${name}|${size}|${lm}|${strategy}`
}

const isExpired = (expiredAt?: number | null) => {
  if (!expiredAt) {
    return true
  }
  return expiredAt - SAFETY_BUFFER_MS <= Date.now()
}

export const getResumeSession = (payload: {
  storageKey: string
  uploadPath: string
  file: File
  targetName?: string
  conflictStrategy?: string
}) => {
  const key = buildKey(
    payload.storageKey,
    payload.uploadPath,
    payload.targetName || payload.file.name,
    payload.file.size,
    payload.file.lastModified,
    payload.conflictStrategy
  )
  const all = readAll()
  const session = all[key]
  if (!session) {
    return null
  }
  if (isExpired(session.expiredAt)) {
    delete all[key]
    writeAll(all)
    return null
  }
  return session
}

export const saveResumeSession = (payload: {
  storageKey: string
  uploadPath: string
  file: File
  uploadUrl: string
  lastOffset: number
  expiredAt?: number | null
  targetName?: string
  conflictStrategy?: string
}) => {
  const file = payload.file
  const key = buildKey(
    payload.storageKey,
    payload.uploadPath,
    payload.targetName || file.name,
    file.size,
    file.lastModified,
    payload.conflictStrategy
  )
  const all = readAll()
  const expiredAt =
    payload.expiredAt && !Number.isNaN(payload.expiredAt)
      ? payload.expiredAt
      : Date.now() + DEFAULT_EXPIRE_MS
  all[key] = {
    uploadUrl: payload.uploadUrl,
    expiredAt,
    lastOffset: payload.lastOffset,
  }
  writeAll(all)
}

export const removeResumeSession = (payload: {
  storageKey: string
  uploadPath: string
  file: File
  targetName?: string
  conflictStrategy?: string
}) => {
  const key = buildKey(
    payload.storageKey,
    payload.uploadPath,
    payload.targetName || payload.file.name,
    payload.file.size,
    payload.file.lastModified,
    payload.conflictStrategy
  )
  const all = readAll()
  if (all[key]) {
    delete all[key]
    writeAll(all)
  }
}
