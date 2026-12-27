export type StorageTypeInfo = {
  key: string
  description: string
}

export type StorageStatusInfo = {
  success?: boolean
  msg?: string
  lastRefreshTime?: string
  expiredAt?: string | null
}

export type StorageSourceAdminItem = {
  id: number
  enable: boolean
  name: string
  key: string
  mountPath?: string | null
  remark: string | null
  type: StorageTypeInfo
  searchEnable: boolean | null
  searchMode: string | null
  orderNum: number | null
  galleryMode: string | null
  galleryAutoRatio: number | null
  galleryAutoMinImageCount: number | null
  refreshTokenInfo?: StorageStatusInfo | null
  initializationInfo?: StorageStatusInfo | null
  compatibilityReadme: boolean | null
  proxyDownloadLimitConfigurable: boolean | null
  proxyUploadLimitConfigurable: boolean | null
  storageProxyLimitSpeed: number | null
  storageProxyUploadLimitSpeed: number | null
}

export type StorageSourceDetail = {
  id: number
  name: string
  key: string
  mountPath?: string | null
  remark: string | null
  type: StorageTypeInfo
  enable: boolean
  searchEnable: boolean
  searchMode: string | null
  orderNum: number | null
  storageSourceAllParam: Record<string, unknown>
  galleryMode: string | null
  galleryAutoRatio: number | null
  galleryAutoMinImageCount: number | null
  compatibilityReadme?: boolean
}

export type SaveStorageSourceResult = {
  id: number
  initializationInfo: StorageStatusInfo | null
}

export type StorageSourceParamOption = {
  label: string
  value: string
}

export type StorageSourceParamDef = {
  order: number
  group: string | null
  subGroup: string | null
  subGroupName: string | null
  key: string
  name: string
  description: string | null
  required: boolean
  defaultValue: string | null
  link: string | null
  linkName: string | null
  pro: boolean
  type: string
  options: StorageSourceParamOption[] | null
  optionAllowCreate: boolean
  condition: string | null
  hidden: boolean
}

export type TestStorageConnectionResult = {
  success: boolean
  message: string | null
  costMs: number
}

export type WebdavCopyCapabilityResult = {
  success: boolean
  directCopySupported: boolean | null
  serverSideFallbackSupported: boolean | null
  streamFallbackSupported: boolean | null
  recommendedFallbackLevel: string | null
  message: string | null
  cleanupSuccess: boolean
  costMs: number
}

export type FilenameEncodingCandidate = {
  encoding: string
  decodedCount: number
  sampleNames: string[]
}

export type FilenameEncodingDetectResult = {
  success: boolean
  recommendedEncoding: string | null
  candidates: FilenameEncodingCandidate[]
  sampleCount: number
  message: string | null
  costMs: number
}

export type StoragePathItem = {
  name: string
  path: string
  fullPath: string
  type: 'FILE' | 'FOLDER'
}

export type StorageContentBrowseItem = {
  name: string
  type: 'FILE' | 'FOLDER'
  visibleFullPath: string
  storageFullPath: string
}

export type StorageContentBrowseResult = {
  visiblePath: string
  storagePath: string
  truncated: boolean
  items: StorageContentBrowseItem[]
}

export type StorageUserPermissionItem = {
  userId: number
  username: string
  nickname?: string
  builtin?: boolean
  rootPath?: string
  enable?: boolean
  proxyLimitSpeed: number | null
  proxyUploadLimitSpeed: number | null
  permissions?: string[]
}

export type StorageUserPermissionResult = {
  storageSourceId: number
  storageSourceName: string
  searchEnable: boolean
  proxyDownloadLimitConfigurable: boolean | null
  proxyUploadLimitConfigurable: boolean | null
  storageProxyLimitSpeed: number | null
  storageProxyUploadLimitSpeed: number | null
  userPermissionList: StorageUserPermissionItem[]
}
