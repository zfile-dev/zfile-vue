import type { StorageTypeInfo } from '~/types/admin/storage'

export interface UserSecuritySummary {
  loaded: boolean
  failed: boolean
  twoFaEnabled: boolean
  twoFaConfigured: boolean
  passkeyCount: number
  ssoCount: number
}

export type PermissionDialogTarget = 'row' | 'batch'

export type PermissionApplyMode = 'replace' | 'add' | 'remove'

export interface PermissionDialogRow {
  storageSourceId: number
  storageSourceName?: string
  storageSourceType?: StorageTypeInfo
  storageSourceEnable?: boolean
  rootPath?: string
  enable?: boolean
  permissions?: string[]
  storageSearchEnable?: boolean
}

export interface PermissionDialogResult {
  mode: PermissionApplyMode
  permissions: string[]
  changes: { storageSourceId: number; permissions: string[] }[]
}
