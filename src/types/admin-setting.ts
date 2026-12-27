import type { HeaderLayout } from '~/types/header-action'

export type SiteConfigVO = {
  siteName: string
  forceBackendAddress: string
  frontDomain: string
  icp: string
  icpLink: string
  loginShowIcp?: boolean
  siteHomeName: string
  siteHomeLogo: string
  siteHomeLogoLink: string
  siteHomeLogoTargetMode: string
  headerLayout: HeaderLayout
  faviconUrl: string
  siteAdminLogoTargetMode: string
  siteAdminVersionOpenChangeLog: boolean
  releaseGuideBaseline?: string
  loginCopyright?: string
  homeCopyright?: string
  favoriteEnabled?: boolean
}

export type SiteConfigUpdate = Partial<
  Omit<SiteConfigVO, 'favoriteEnabled' | 'releaseGuideBaseline'>
>

export type ViewConfigVO = {
  favoriteEnabled: boolean
  fileTreeEnabled: boolean
  standalonePreview: boolean
  rootViewMode: 'all' | 'first' | 'mixed'
  layout: string
  mobileLayout: string
  tableSize: string
  customVideoSuffix: string
  customImageSuffix: string
  customAudioSuffix: string
  customTextSuffix: string
  customOfficeSuffix: string
  customKkFileViewSuffix: string
  fileIconConfig?: string
  previewerPriority: string
  showAnnouncement: boolean
  announcement: string | null
  customCss: string
  customJs: string
  loginCustomCss: string
  loginCustomJs: string
  adminCustomCss: string
  adminCustomJs: string
  fileClickMode: string
  mobileFileClickMode: string
  folderClickMode: string
  mobileFolderClickMode: string
  actionMode: string
  mobileActionMode: string
  onlyOfficeUrl: string
  onlyOfficeCallbackBaseUrl: string
  onlyOfficeSecret: string
  kkFileViewUrl: string
  kkFileViewOpenMode: string
  kkFileViewShowNewTabButton: boolean
  kkFileViewAccessKey: string
  kkFileViewWatermarkEnabled: boolean
  kkFileViewWatermarkText: string
  maxShowSize: number
  loadMoreSize: number
  autoLoadMore: boolean
  defaultSortField: string
  defaultSortOrder: string
  folderFirst: boolean
  defaultSavePwd: boolean
  showFolderPasswordBadge: boolean
  enableNormalDownloadConfirm: boolean
  enablePackageDownloadConfirm: boolean
  enableBatchDownloadConfirm: boolean
  onlyOfficeHistoryEnabled?: boolean
  onlyOfficeHistoryDirName?: string
  onlyOfficeHistoryDirVisible?: boolean
  onlyOfficeHistoryRetentionVersions?: number
  onlyOfficeHistoryRetentionDays?: number
}

export type ViewConfigUpdate = Partial<ViewConfigVO>

export interface ViewConfigPatch {
  rootViewMode: 'all' | 'first' | 'mixed'
}

export type SecurityConfigVO = {
  showLogin: boolean
  secureLoginEntry: string
  loginCaptchaMode: string
  loginCaptchaFailThreshold: number
  loginCaptchaResetWindowMinutes: number
  loginIpLockEnabled: boolean
  loginIpFailThreshold: number
  loginIpFailWindowMinutes: number
  loginIpLockMinutes: number
  loginTurnstileEnable: boolean
  loginTurnstileSiteKey: string
  loginTurnstileSecretConfigured: boolean
  loginTurnstileSecretKey?: string
  clearLoginTurnstileSecretKey?: boolean
  loginTurnstileToken?: string
  passwordLoginEnable: boolean
  passkeyEnable: boolean
  passkeyAutoLogin: boolean
  twoFactorEnable: boolean
  passwordMinStrength: number
  passwordExpireDays: number
  passwordHistoryCount: number
  passwordMinLength: number
  passwordChangeLogoutSessions: boolean
}

export type SecurityConfigUpdate = Partial<Omit<SecurityConfigVO, 'loginTurnstileSecretConfigured'>>

export type GuestConfigVO = {
  guestHomepageMode: string
  guestHomepageScope: string
  guestHomepageTitle: string
  guestHomepageMessage: string
  guestHomepageShowLoginButton: boolean
  guestIndexHtml: string
}

export type GuestConfigUpdate = Partial<GuestConfigVO>

export type SessionConfigVO = {
  sessionExpireOptions: number[]
  sessionExpireDefault: number
}

export type ShareConfigVO = {
  shareExpireOptions: number[]
  shareExpireDefault: number
  shareAllowAnonymous: boolean
}

export type ShareConfigUpdate = Partial<ShareConfigVO>

export interface TestRuleMatcherRequest {
  ruleType: 'ip' | 'regex' | 'antPath' | 'springSimple'
  rules: string
  testValue: string
}

export type AccessConfigVO = {
  accessIpBlocklist: string
  accessUaBlocklist: string
  customClientIpHeaders: string
  trustedProxyCidrs: string
}

export type AccessConfigUpdate = Partial<AccessConfigVO>

export type ClientIpPresetsVO = {
  recommendedClientIpHeaders: string
  recommendedTrustedProxyCidrs: string
  cloudflareTrustedProxyCidrs: string
}

export type LinkExpireTime = {
  value?: number
  unit?: string
  seconds?: number
}

export type LinkConfigVO = {
  recordDirectLinkDownloadLog: boolean
  recordShortLinkDownloadLog: boolean
  recordProxyDownloadLog: boolean
  recordFrontendDownloadLog: boolean
  recordPreviewLog: boolean
  allowActiveContentPreview: boolean
  refererType: 'off' | 'white_list' | 'black_list'
  refererAllowEmpty: boolean
  refererValue: string
  directLinkPrefix: string
  showShortLink: boolean
  showPathLink: boolean
  linkLimitSecond: number | null
  linkDownloadLimit: number | null
  linkExpireTimes: LinkExpireTime[]
}

export type LinkSettingFields = Omit<LinkConfigVO, 'downloadTrendHideEmpty' | 'downloadTrendSmooth'>
export type LinkConfigUpdate = Partial<LinkSettingFields>

export type UploadConfigVO = {
  tusStoragePath: string
  tusUploadExpiration: number
  tusChunkSize: number
  tusMaxUploadSize: number
  maxFileUploads: number
  onedriveChunkSize: number
  s3ChunkSize: number
  upyunChunkSize: number
  uploadIgnorePatterns: string
}

export type UploadConfigUpdate = Partial<UploadConfigVO>

export type TusStorageStatusVO = {
  storagePath: string
  defaultStoragePath: string
  usingDefault: boolean
  runAsUser: string
  available: boolean
  reason: string | null
  usableSpace: number | null
}

export type WebDAVConfigVO = {
  webdavEnable: boolean
  webdavProxy: boolean
}

export type WebDAVConfigUpdate = Partial<WebDAVConfigVO>

export type SecurityPageConfig = SecurityConfigVO & SessionConfigVO

export interface LinkLimitInfo {
  key: string
  value: number
  expiredTime?: string | null
  ttl?: number | null
}

export interface OnlyOfficeConfigTestResult {
  success: boolean
  urlReachable: boolean
  dsHealthy: boolean
  jwtEnabled: boolean | null
  secretChecked: boolean
  secretValid: boolean | null
  version: string | null
  message: string | null
  suggestion: string | null
  costMs: number
}
