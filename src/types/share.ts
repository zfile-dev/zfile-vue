import type { FileItemResult } from '~/types/home'

export interface SharePermission {
  preview: boolean
  download: boolean
  batchDownload: boolean
  packageDownload: boolean
}

export type SharePermissionKey = keyof SharePermission

export type ShareEntry = {
  name: string
  type: 'FILE' | 'FOLDER'
}

export type ShareLinkInfo = {
  shareKey: string
  needPassword?: boolean | null
  expired?: boolean | null
  expireDate?: string | null
  storageKey?: string | null
  storageId?: number | null
  storageName?: string | null
  sharePath?: string | null
  shareEntries?: ShareEntry[] | null
  shareType?: string | null
  createDate?: string | null
  accessCount?: number | null
  downloadCount?: number | null
  password?: string | null
  userId?: number | null
  username?: string | null
  nickname?: string | null
  ignoreFolderPassword?: boolean | null
  permission?: SharePermission | null
}

export type CreateShareLinkResult = {
  shareKey: string
}

export type ShareFileInfoResult = {
  fileItemList: FileItemResult[]
  currentPath: string
  passwordPattern?: string | null
  shareLinkInfo: ShareLinkInfo
  permission?: Partial<FolderPermission> | null
}
