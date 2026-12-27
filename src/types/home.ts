import type { StorageTypeInfo } from '~/types/admin/storage'

export type FileItemResult = {
  name: string
  displayName?: string
  time?: string
  size?: number
  type: 'FILE' | 'FOLDER'
  path: string
  url?: string
  downloadUrl?: string | null
  passwordProtected?: boolean
  favorited?: boolean
  favoriteId?: number
  thumbnailUrl?: string | null
}

export type DirectoryCacheInfo = {
  hit: boolean
  cachedAt: number | null
  expireAt: number | null
  ttlSeconds: number
  defaultRule?: boolean
  rulePath: string | null
}

export type FileInfoResult = {
  deferredUrls?: boolean
  files: FileItemResult[]
  passwordPattern?: string
  cache?: DirectoryCacheInfo | null
}

export type StorageSourceItem = {
  mountPath?: string | null
  id?: number | null
  name: string
  key: string
  type: StorageTypeInfo
  searchEnable?: boolean
  galleryMode?: string
  galleryAutoRatio?: number
  galleryAutoMinImageCount?: number
}

export type SearchTaskStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'CANCELLED' | 'FAILED'

export type SearchTaskResult = {
  taskId: string
  status: SearchTaskStatus
  scannedFolders: number
  scannedItems: number
  matchedItems: number
  currentPath?: string
  elapsedMillis: number
  truncated: boolean
  message?: string
  nextResultOffset: number
  results: FileItemResult[]
}

export type BatchGenerateLinkResult = {
  address: string
}
