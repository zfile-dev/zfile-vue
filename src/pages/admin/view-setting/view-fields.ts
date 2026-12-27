import { defineSettingFieldContext } from '~/composables/admin/settingFieldContext'
import type { AdminHue } from '~/types/admin/hue'
import type { ViewConfigVO } from '~/types/admin-setting'

export const VIEW_ROW_FIELDS = {
  favoriteEnabled: ['favoriteEnabled'],
  layout: ['layout'],
  mobileLayout: ['mobileLayout'],
  rootViewMode: ['rootViewMode'],
  fileTreeEnabled: ['fileTreeEnabled'],
  showFolderPasswordBadge: ['showFolderPasswordBadge'],
  defaultSavePwd: ['defaultSavePwd'],
  sort: ['defaultSortField', 'defaultSortOrder', 'folderFirst'],
  batchLoad: ['maxShowSize', 'loadMoreSize', 'autoLoadMore'],
  fileClickMode: ['fileClickMode'],
  mobileFileClickMode: ['mobileFileClickMode'],
  folderClickMode: ['folderClickMode'],
  mobileFolderClickMode: ['mobileFolderClickMode'],
  actionMode: ['actionMode'],
  mobileActionMode: ['mobileActionMode'],
  downloadConfirm: [
    'enableNormalDownloadConfirm',
    'enableBatchDownloadConfirm',
    'enablePackageDownloadConfirm',
  ],
  standalonePreview: ['standalonePreview'],
  fileIcons: ['fileIconConfig'],
  previewers: [
    'customVideoSuffix',
    'customAudioSuffix',
    'customImageSuffix',
    'customTextSuffix',
    'customOfficeSuffix',
    'customKkFileViewSuffix',
    'previewerPriority',
  ],
  onlyOfficeUrl: ['onlyOfficeUrl'],
  onlyOfficeCallbackBaseUrl: ['onlyOfficeCallbackBaseUrl'],
  onlyOfficeSecret: ['onlyOfficeSecret'],
  kkFileViewUrl: ['kkFileViewUrl'],
  kkFileViewAccessKey: ['kkFileViewAccessKey'],
  kkFileViewOpenMode: ['kkFileViewOpenMode', 'kkFileViewShowNewTabButton'],
  kkFileViewWatermark: ['kkFileViewWatermarkEnabled', 'kkFileViewWatermarkText'],
  onlyOfficeHistory: [
    'onlyOfficeHistoryEnabled',
    'onlyOfficeHistoryRetentionVersions',
    'onlyOfficeHistoryRetentionDays',
    'onlyOfficeHistoryDirName',
    'onlyOfficeHistoryDirVisible',
  ],
  announcement: ['showAnnouncement', 'announcement'],
  customCss: ['customCss'],
  customJs: ['customJs'],
  loginCustomCss: ['loginCustomCss'],
  loginCustomJs: ['loginCustomJs'],
  adminCustomCss: ['adminCustomCss'],
  adminCustomJs: ['adminCustomJs'],
} as const satisfies Record<string, readonly (keyof ViewConfigVO)[]>

export type ViewRowName = keyof typeof VIEW_ROW_FIELDS

export const VIEW_SECTION_ROWS: Record<string, readonly ViewRowName[]> = {
  'view-setting-home': [
    'layout',
    'mobileLayout',
    'rootViewMode',
    'fileTreeEnabled',
    'favoriteEnabled',
    'showFolderPasswordBadge',
    'defaultSavePwd',
    'sort',
    'batchLoad',
  ],
  'view-setting-interaction': [
    'fileClickMode',
    'mobileFileClickMode',
    'folderClickMode',
    'mobileFolderClickMode',
    'actionMode',
    'mobileActionMode',
    'downloadConfirm',
  ],
  'view-setting-icons': ['fileIcons'],
  'view-setting-previewer': ['standalonePreview', 'previewers'],
  'view-setting-onlyoffice': [
    'onlyOfficeUrl',
    'onlyOfficeSecret',
    'onlyOfficeCallbackBaseUrl',
    'onlyOfficeHistory',
  ],
  'view-setting-kkfileview': [
    'kkFileViewUrl',
    'kkFileViewAccessKey',
    'kkFileViewOpenMode',
    'kkFileViewWatermark',
  ],
  'view-setting-announcement': ['announcement'],
  'view-setting-custom-code': [
    'customCss',
    'customJs',
    'loginCustomCss',
    'loginCustomJs',
    'adminCustomCss',
    'adminCustomJs',
  ],
}

export const VIEW_SECTION_HUES: Record<string, AdminHue> = {
  'view-setting-home': 'teal',
  'view-setting-interaction': 'amber',
  'view-setting-onlyoffice': 'blue',
  'view-setting-kkfileview': 'teal',
}

const fieldContext = defineSettingFieldContext<ViewRowName, keyof ViewConfigVO>('viewFieldChanges')

export const provideViewFieldChanges = fieldContext.provide

export const useViewFieldChanges = fieldContext.use
