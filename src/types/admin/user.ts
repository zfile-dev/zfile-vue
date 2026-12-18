import type { StorageTypeInfo } from '~/types/admin/storage'

export type UserStorageSourceDetail = {
  id?: number | null
  userId?: number | null
  storageSourceId: number
  storageSourceName?: string
  storageSourceType?: StorageTypeInfo
  storageSourceEnable?: boolean
  rootPath: string
  enable: boolean
  proxyLimitSpeed?: number | null
  proxyUploadLimitSpeed?: number | null
  proxyDownloadLimitConfigurable?: boolean
  proxyUploadLimitConfigurable?: boolean
  permissions: string[]
}

export interface BatchUserPermissionRequest {
  storageIds: number[]
  userIds: number[]
  operation: 'ADD' | 'REMOVE' | 'REPLACE'
  enableAccess: boolean
  permissions: string[]
}

export type UserSsoProvider = {
  provider: string
  name: string
  enabled: boolean
}

export type UserDetail = {
  loginPolicy?: string
  availableLoginMethods?: string[]
  id: number
  username: string
  nickname: string
  email: string | null
  emailVerified: boolean
  pendingEmail: string | null
  defaultPermissions: string[]
  userStorageSourceList: UserStorageSourceDetail[]
  enable: boolean
  createTime: string
  twoFaEnabled?: boolean
  passkeyCount?: number
  ssoBindingCount?: number
  ssoProviders?: UserSsoProvider[]
  ldapManaged?: boolean
  adminLoginRedirect?: string | null
}

export interface UserListQuery {
  keyword?: string
  enable?: boolean | null
  searchDate?: string[]
  sortField?: string
  sortAsc?: boolean
  hideDisabledStorage?: boolean
}

export interface CheckUsernameDuplicateQuery {
  id?: number | null
  username: string
}

export interface CopyUserPayload {
  fromId: number | string | null
  toUsername: string
  toNickname: string
  toPassword: string
}

export type AdminUserPasskeyItem = {
  credentialId: string
  deviceName: string
  createdAt?: string
  lastUsedAt?: string
}

export type UserSsoBinding = {
  id: number
  userId: number
  ssoConfigId: number
  provider: string
  providerName: string
  providerIcon: string
  protocolType: string
  externalUsername?: string
  maskedEmail?: string
  displayName?: string
  providerEnabled: boolean
  createdAt?: string
  lastLoginAt?: string
}
