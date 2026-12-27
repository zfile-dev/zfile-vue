import type { Component, Ref } from 'vue'
import type { AdminMenuContribution } from '~/types/admin-menu'
import type { DownloadRow } from '~/types/file-operator'
import type { ShareActionRow } from '~/composables/file/useShareActions'
import type { DashboardSection } from '~/composables/admin/dashboard/useDashboardSort'
import type { SecurityOverview } from '~/api/admin/dashboard'
import type { UploadBatchFinishedTarget } from '~/services/upload/types'

export type LicenseTier = 'basic' | 'pro' | 'max'

export interface LicenseState {
  proAuthorized: Readonly<Ref<boolean>>
  maxAuthorized: Readonly<Ref<boolean>>
  licenseTier: Readonly<Ref<LicenseTier>>
  licenseExpiresAt: Readonly<Ref<number | null>>
  licenseMaxUsers: Readonly<Ref<number | null>>
  licenseMaxStorages: Readonly<Ref<number | null>>
}

export interface FileSearchState {
  showSearchResult: Ref<boolean>
  searchRunning: Readonly<Ref<boolean>>
  searchStopped: Readonly<Ref<boolean>>
  searchResultKeyword: Ref<string>
  searchResultMode: Ref<string>
  searchAction: (searchMode: string) => Promise<void>
  resetSearch: () => void
  suspendSearch: () => void
  restoreSearch?: () => void
}

export interface FileHeaderSearchContext {
  currentStorageKey: Readonly<Ref<string>>
  findStorageByKey: (key: string) => Record<string, unknown> | undefined
  loadFile: () => void
}

export interface FileHeaderSearch {
  searchAvailable: Readonly<Ref<boolean>>
}

export interface FileDownloadRequest {
  rows: DownloadRow[]
  storageKey: string | undefined
  currentPath: string
}

export interface FileBatchDownloadHandlers {
  batchDownloadFiles: (request: FileDownloadRequest) => void
  packageDownloadFiles: (request: FileDownloadRequest) => void
}

export interface ShareBatchDownloadContext {
  buildDownloadUrl: (row: ShareActionRow) => string
  reportShareDownloadWithFiles: (...args: unknown[]) => void
}

export interface ShareDownloadRequest {
  rows: ShareActionRow[]
  shareKey: string
  password: string
  folderPassword: (path: string) => string
  currentPath: string
}

export interface ShareBatchDownloadHandlers {
  batchDownload: (request: ShareDownloadRequest) => void
  packageDownload: (request: ShareDownloadRequest) => void
}

export interface LoginSuccessPayload {
  token: string
  isAdmin: boolean
  adminLoginRedirect?: string
  passwordExpired?: boolean
}

export interface LoginMethodContext {
  loginEntry: Readonly<Ref<string>>
  handleLoginSuccess: (payload: LoginSuccessPayload) => void
  handleLoginFailure: (error: unknown, requiresOtp?: boolean) => void
}

export interface LoginMethod {
  label: Readonly<Ref<string | null>>
  submit: (loginData: Record<string, unknown>) => void
  loadConfig: () => Promise<void>
}

export interface OfficeHistoryContext {
  getFileInfo: () =>
    | { storageKey?: string; path?: string; password?: string; shareKey?: string }
    | null
    | undefined
  getEditor: () => OfficeHistoryEditor | null | undefined
  rebuildEditor: () => void
}

export interface OfficeHistoryEditor {
  refreshHistory: (data: unknown) => void
  setHistoryData: (data: unknown) => void
}

export interface OfficeHistory {
  editorEvents: () => Record<string, unknown>
}

export interface DashboardSectionContribution {
  section: DashboardSection
  after: string
  component: Component
}

type SecurityCountKey = {
  [K in keyof SecurityOverview]: SecurityOverview[K] extends number ? K : never
}[keyof SecurityOverview]

export interface DashboardSecurityKpi {
  label: string
  key: SecurityCountKey
  icon: Component
  href: string
  color: string
  pro?: boolean
  proTier?: 'pro' | 'max'
  authorized: boolean
  lockHref?: string
}

export interface UserEditProfile {
  title?: string
  notice?: string
  identityReadonly?: boolean
  credentialTip?: string
  hideSecurityCredentials?: boolean
}

export interface UserEditTarget {
  id?: number | string | null
  ldapManaged?: boolean
  [key: string]: unknown
}

export interface UserSystemPermissionEntry {
  id: number
  label: string
  icon: Component
  testId: string
  visible: Readonly<Ref<boolean>>
}

export interface UserListExtension {
  systemPermissions: UserSystemPermissionEntry[]
  hiddenUserIds: number[]
  load: () => void
}

export interface UserSecurityBadge {
  visible: (user: Record<string, unknown>) => boolean
  component: Component
}

export interface ExtensionProviders {
  license: () => LicenseState
  showInvalidLicenseNotice: () => Promise<void>
  fileSearch: () => FileSearchState
  fileHeaderSearch: (context: FileHeaderSearchContext) => FileHeaderSearch
  fileBatchDownload: () => FileBatchDownloadHandlers
  shareBatchDownload: (context: ShareBatchDownloadContext) => ShareBatchDownloadHandlers
  ldapLoginEnabled: (entry: string) => Promise<boolean>
  loginMethod: (context: LoginMethodContext) => LoginMethod
  officeHistory: (context: OfficeHistoryContext) => OfficeHistory
  userList: () => UserListExtension
  fileUploadFinished: (targets: UploadBatchFinishedTarget[]) => Promise<void>
}

export interface ExtensionContributions {
  adminMenu: AdminMenuContribution
  adminLayoutSetup: () => void
  dashboardSections: DashboardSectionContribution
  dashboardSecurityKpis: () => DashboardSecurityKpi[]
  userEditProfiles: (user: UserEditTarget) => UserEditProfile | undefined
  userSecurityBadges: UserSecurityBadge
}

export type ExtensionSlotName =
  | 'mcp.personal'
  | 'mcp.members'
  | 'mcp.audit'
  | 'mcp.audit-settings'
  | 'file-header.search-trigger'
  | 'file-header.search-status'
  | 'file-header.search-restore'
  | 'file-header.search-dialog'
  | 'file-header.dir-cache-status'
  | 'admin.site-setting.compliance'
  | 'admin.view-setting.onlyoffice'
  | 'admin.dashboard.actions'
  | 'admin.dashboard.dialogs'
  | 'admin.dashboard.kpi-cards'
  | 'admin.sso.directory'
  | 'admin.storage-edit.search'
  | 'admin.storage-list.card-action'
  | 'admin.storage-list.card-icon-badge'
  | 'admin.permission.proxy-limit-locked'
  | 'admin.storage-filter.tour'
