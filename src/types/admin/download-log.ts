export type DownloadLogItem = {
  id: number
  downloadType: string
  path: string
  storageType?: { key: string; description: string }
  storageName?: string
  storageKey?: string
  createTime: string
  ip?: string
  shortKey?: string
  shareKey?: string
  userAgent?: string
  referer?: string
  shortLink?: string
  pathLink?: string
  fileCount?: number
  fileList?: string
}

export type DownloadStorageOption = {
  storageKey: string
  storageName?: string
}
