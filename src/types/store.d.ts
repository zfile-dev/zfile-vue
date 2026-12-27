interface FolderPermission {
  download?: boolean
  preview?: boolean
  upload?: boolean
  uploadOverwrite?: boolean
  uploadActiveContent?: boolean
  rename?: boolean
  copy?: boolean
  move?: boolean
  delete?: boolean
  newFolder?: boolean
  newFile?: boolean
  search?: boolean
  textEdit?: boolean
  onlyOfficeEdit?: boolean
  generateLink?: boolean
  generateShortLink?: boolean
  copyDownloadLink?: boolean
  batchDownload?: boolean
  packageDownload?: boolean
  createShareLink?: boolean
  customShareKey?: boolean
  customShortLinkKey?: boolean
  ignoreShareFolderPassword?: boolean
}

interface StorageMetadata {
  uploadType: string | null
  supportRenameFolder: boolean | null
  supportMoveFolder: boolean | null
  supportCopyFolder: boolean | null
  supportDeleteNotEmptyFolder: boolean | null
  needCreateFolderBeforeUpload: boolean | null
  resumableUpload: boolean
}

interface FolderConfig {
  storageId: number | null
  readmeConfigId: number | null
  readmeFilePath: string | null
  readmeText: string | null
  proxyUpload: boolean
  readmeDisplayMode: string | null
  galleryMode: 'OFF' | 'STORAGE' | 'DIRECTORY_RATIO'
  galleryAutoRatio: number
  galleryAutoMinImageCount: number
  permission: FolderPermission
  metadata: StorageMetadata
  rootPath: string | null
}

interface LinkExpireTime {
  seconds: number
  label?: string
}

interface GlobalConfig {
  siteName: string
  directLinkPrefix: string
  infoEnable: boolean
  recordDownloadLog: boolean
  showShortLink: boolean
  showPathLink: boolean
  tableSize: string
  fileTreeEnabled: boolean
  standalonePreview: boolean
  rootViewMode: 'all' | 'first' | 'mixed'
  fileClickMode: string
  folderClickMode: string
  actionMode: string
  mobileFileClickMode: string
  mobileFolderClickMode: string
  mobileActionMode: string
  icp: string
  icpLink?: string
  loginShowIcp?: boolean
  loginCopyright?: string
  homeCopyright?: string
  announcement: string | null
  layout: string
  mobileLayout: string
  showAnnouncement: boolean
  searchEnable: boolean
  passwordLoginEnable?: boolean
  showLogin: boolean
  siteHomeName: string
  siteHomeLogo: string
  siteHomeLogoLink: string
  siteHomeLogoTargetMode: string
  headerLayout: import('~/types/header-action').HeaderLayout
  maxShowSize: number
  loadMoreSize: number
  autoLoadMore: boolean
  defaultSortField: string
  defaultSortOrder: string
  folderFirst: boolean
  linkExpireTimes: LinkExpireTime[] | string
  forceBackendAddress: string
  tusUploadUri: string
  tusChunkSize: number
  tusUploadExpiration: number
  onedriveChunkSize: number
  s3ChunkSize: number
  upyunChunkSize: number
  enableNormalDownloadConfirm: boolean
  enableBatchDownloadConfirm: boolean
  enablePackageDownloadConfirm: boolean
  maxFileUploads?: number
  onlyOfficeUrl?: string
  kkFileViewUrl?: string
  kkFileViewShowNewTabButton?: boolean
  kkFileViewAccessKey?: string
  kkFileViewWatermarkEnabled?: boolean
  kkFileViewWatermarkText?: string
  customCss?: string
  customJs?: string
  loginCustomCss?: string
  loginCustomJs?: string
  fileIconConfig?: string
  previewerPriority?: string
  /** 仪表盘区块 id 顺序；缺省时用前端默认顺序 */
  dashboardSectionOrder?: string[]
  /** 文件收藏全局开关；缺省按开启处理 */
  favoriteEnabled?: boolean
  [key: string]: unknown
  guestHomepageScope: string
  shareExpireOptions: number[]
  shareExpireDefault: number | null
  uploadIgnorePatterns: string
  passwordMinStrength: number
  passwordMinLength: number
  passwordExpireDays: number
  passwordHistoryCount: number
  licenseMaxUsers?: number | null
  licenseMaxStorages?: number | null
  /** 监控图平滑（EWMA）开关；缺省按开启处理 */
  monitorEwmaEnabled?: boolean
}

interface LoginInfo {
  loginPolicy?: string
  isLogin: boolean | null
  isAdmin: boolean | null
  username: string
  nickname: string
  adminLoginRedirect: string
}
