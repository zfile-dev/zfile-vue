import type { Component } from 'vue'
import { type FileListItem } from '~/stores/file-data'

export type ActionMode = 'normal' | 'mobile' | 'share'
export type ActionScope = 'file' | 'global'
export type SwitchViewTarget = 'table' | 'card' | 'gallery'
export type SwitchGroupingTarget = 'none' | 'time' | 'size' | 'type'

export interface ActionOption {
  mode?: ActionMode
}

export interface PreviewerOption {
  key: string
  name?: string
  label?: string
}

export type ActionRow = FileItem &
  FileListItem & {
    availablePreviewers?: PreviewerOption[]
  }

export interface ActionPermission {
  open: boolean
  preview: boolean
  download: boolean
  batchDownload: boolean
  packageDownload: boolean
  copyDownloadLink: boolean
  pathLink: boolean
  shortLink: boolean
  bothLink: boolean
  createShareLink: boolean
  rename: boolean
  move: boolean
  copy: boolean
  delete: boolean
  newFolder: boolean
  newFile: boolean
  upload: boolean
  uploadFolder: boolean
}

export interface ActionSelectStatistics {
  isSelected: boolean
  isSingleSelect: boolean
  isMultiSelect: boolean
  isAllFile: boolean
  isAllFolder: boolean
  isSingleSelectFile: boolean
  isSingleSelectFolder: boolean
}

export interface ActionPermissionRequirement {
  keys: (keyof ActionPermission)[]
  match?: 'all' | 'any'
}

export type ActionPermissions =
  | ActionPermissionRequirement
  | ((_statistics: ActionSelectStatistics) => ActionPermissionRequirement)

// 取值含义：true=支持，false=明确不支持，null=未知/未加载（按支持处理，交由后端兜底）。
export interface ActionMetadata {
  supportRenameFolder: boolean | null
  supportMoveFolder: boolean | null
  supportCopyFolder: boolean | null
  supportCopyFile: boolean | null
}

export interface ActionSubItem {
  key: string
  label: string
  permissions?: ActionPermissions
  icon?: Component
  isActive?: boolean
  /** 父项允许提升时，子项可用 false 排除自己。 */
  promotable?: boolean
  handler: () => void
}

export interface ActionHandlers {
  openRow: (row: ActionRow | null) => void
  openNewTab: (row: ActionRow | null) => void
  openKkFileView: (row: ActionRow) => void
  downloadSingleFile: (row?: ActionRow | null) => void
  downloadShareFile: () => void
  batchDownloadFiles: (rows?: ActionRow[] | null) => void
  packageDownloadFiles: () => void
  batchDownloadShare: () => void
  packageDownloadShare: () => void
  copyDownloadLink: () => void
  copyPathLinks: () => Promise<void>
  copyShareDownload: () => Promise<void>
  openGenerateLinkDialog: (type: string) => void
  openCreateShareDialog: () => void
  rename: () => void
  moveTo: () => void
  copyTo: () => void
  newFolder: (basePath?: string) => void | Promise<void>
  newFile: (basePath?: string | null, presetType?: string | null) => void | Promise<void>
  openUploadDialog: () => void
  openUploadFolderDialog: () => void
  batchDelete: () => void
  reload: () => void
  refreshDirectory: () => void
  toggleFavorite: (row: ActionRow | null) => void
  openWith: (previewerKey: string) => void
  openInFolder: (row: ActionRow | null) => void
  switchViewType: (targetType: SwitchViewTarget) => void
  switchGroupingMode: (targetType: SwitchGroupingTarget) => void
  toggleGroupingIncludeFolder: () => void
  openSetting: () => void
}

export interface ActionCtx {
  mode: ActionMode
  isShareMode: boolean
  permission: ActionPermission
  globalConfig: GlobalConfig
  selectRow: ActionRow | null
  selectRows: ActionRow[]
  selectStatistics: ActionSelectStatistics
  metadata: ActionMetadata
  handlers: ActionHandlers
}

export interface ActionDef {
  key: string
  pro?: boolean
  followKey?: string
  label?: string | ((ctx: ActionCtx) => string)
  // 未指定时，操作栏沿用菜单文案。
  shortLabel?: string | ((ctx: ActionCtx) => string)
  icon?: Component | ((ctx: ActionCtx) => Component)
  desc?: string | ((ctx: ActionCtx) => string)
  shortcut?: string
  group?: string
  order?: number
  scope?: ActionScope
  modes?: ActionMode[]
  selectionVisible?: (_statistics: ActionSelectStatistics) => boolean
  permissions?: ActionPermissions
  permissionExempt?: (_ctx: ActionCtx) => boolean
  visible?: (ctx: ActionCtx) => boolean
  disabled?: (ctx: ActionCtx) => boolean
  disabledReason?: string | ((ctx: ActionCtx) => string)
  handler?: (ctx: ActionCtx) => void
  subMenu?: boolean
  getSubItems?: (ctx: ActionCtx) => ActionSubItem[]
  promotableSubItems?: boolean
}

export interface FileAction {
  key: string
  label: string
  shortLabel?: string
  icon?: Component
  desc?: string
  shortcut?: string
  group: string
  order: number
  scope: ActionScope
  disabled?: boolean
  disabledReason?: string
  rawHandler?: (ctx: ActionCtx) => void
  subMenu: boolean
  subItems: ActionSubItem[]
  isActive?: boolean
  handler: () => void
}
