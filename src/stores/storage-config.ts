import { parseFileIcons } from '~/utils/file-icons'
import { defineStore } from 'pinia'

import useFileSelect from '~/composables/file/useFileSelect'
import type { RootViewMode } from '~/utils/root-view'
import type { HeaderLayout } from '~/types/header-action'
import { GALLERY_MODES, type GalleryMode } from '~/utils/gallery-mode'

let { selectStatistics } = useFileSelect()

interface StoragePermission extends FolderPermission {
  open: boolean
  link?: boolean
  pathLink?: boolean
  shortLink?: boolean
  bothLink?: boolean
  uploadFolder?: boolean
}

export interface ShareRuntime {
  shareKey: string
  storageKey: string
}

const emptyFolderConfig = () => ({
  storageId: null as number | null,
  readmeConfigId: null as number | null,
  readmeFilePath: null as string | null,
  readmeText: null,
  proxyUpload: false,
  readmeDisplayMode: null,
  galleryMode: GALLERY_MODES.OFF as GalleryMode,
  galleryAutoRatio: 70,
  galleryAutoMinImageCount: 3,
  permission: {} as FolderPermission,
  metadata: {
    uploadType: null,
    supportRenameFolder: null,
    supportMoveFolder: null,
    supportCopyFolder: null,
    supportCopyFile: null as boolean | null,
    supportDeleteNotEmptyFolder: null,
    needCreateFolderBeforeUpload: null,
    resumableUpload: true,
  },
  rootPath: null,
})

const useStorageConfigStore = defineStore('storageConfigStore', {
  state: () => {
    return {
      globalConfig: {
        demoSite: false,
        siteName: '',
        directLinkPrefix: '',
        infoEnable: false,
        recordDownloadLog: false,
        showShortLink: false,
        showPathLink: false,
        tableSize: 'small',
        fileTreeEnabled: true,
        standalonePreview: false,
        rootViewMode: 'all' as RootViewMode,
        headerLayout: 'dual' as HeaderLayout,
        fileClickMode: 'dbclick',
        folderClickMode: 'dbclick',
        actionMode: 'context',
        mobileFileClickMode: 'dbclick',
        mobileFolderClickMode: 'dbclick',
        mobileActionMode: 'both',
        icp: '',
        icpLink: '',
        loginShowIcp: true,
        announcement: null as string | null,
        layout: 'full',
        mobileLayout: 'full',
        showAnnouncement: false,
        searchEnable: false,
        passwordLoginEnable: true as boolean | undefined,
        showLogin: false,
        guestHomepageScope: 'fileHome',
        siteHomeName: '首页',
        siteHomeLogo: '',
        siteHomeLogoLink: '',
        siteHomeLogoTargetMode: '',
        maxShowSize: 1000,
        loadMoreSize: 50,
        autoLoadMore: false,
        defaultSortField: 'name',
        defaultSortOrder: 'asc',
        folderFirst: true,
        linkExpireTimes: '',
        shareExpireOptions: [] as number[],
        shareExpireDefault: null as number | null,
        forceBackendAddress: '',
        tusUploadUri: '/api/tus/upload',
        tusChunkSize: 40 * 1024 * 1024,
        tusUploadExpiration: 86400000,
        onedriveChunkSize: 10 * 1024 * 1024,
        s3ChunkSize: 5 * 1024 * 1024,
        upyunChunkSize: 5 * 1024 * 1024,
        enableNormalDownloadConfirm: true,
        enableBatchDownloadConfirm: true,
        enablePackageDownloadConfirm: true,
        maxFileUploads: 1 as number | undefined,
        fileIconConfig: '' as string | undefined,
        previewerPriority: '' as string | undefined,
        onlyOfficeUrl: undefined as string | undefined,
        kkFileViewUrl: undefined as string | undefined,
        kkFileViewShowNewTabButton: undefined as boolean | undefined,
        kkFileViewAccessKey: undefined as string | undefined,
        kkFileViewWatermarkEnabled: undefined as boolean | undefined,
        kkFileViewWatermarkText: undefined as string | undefined,
        uploadIgnorePatterns: '',
        passwordMinStrength: 3,
        passwordMinLength: 8,
        passwordExpireDays: 0,
        passwordHistoryCount: 3,
        customCss: '',
        customJs: '',
        loginCustomCss: '',
        loginCustomJs: '',
        loginCopyright:
          '© {{year}} [ZFile](https://github.com/zfile-dev/zfile). All rights reserved.',
        homeCopyright:
          '© {{year}} [ZFile](https://github.com/zfile-dev/zfile). All rights reserved.',
        licenseMaxUsers: undefined as number | null | undefined,
        licenseMaxStorages: undefined as number | null | undefined,
        dashboardSectionOrder: undefined as string[] | undefined,
        monitorEwmaEnabled: undefined as boolean | undefined,
        favoriteEnabled: undefined as boolean | undefined,
      },
      loginInfo: {
        isLogin: null as boolean | null,
        isAdmin: null as boolean | null,
        username: '',
        nickname: '',
        adminLoginRedirect: '',
        loginPolicy: undefined as string | undefined,
        ldapManaged: false,
      },
      folderConfig: emptyFolderConfig(),
      user: {
        rootPath: '',
      },
      shareRuntime: {
        shareKey: '',
        storageKey: '',
      } as ShareRuntime,
    }
  },
  getters: {
    fileIcons: (state) => parseFileIcons(state.globalConfig.fileIconConfig),
    isSharePreview: (state) => Boolean(state.shareRuntime.shareKey),
    textEditUnavailableReason: (state) => {
      if (state.shareRuntime.shareKey) return '分享文件仅支持只读预览。'
      const permission = state.folderConfig.permission
      const missing = [
        !permission.textEdit && '文本编辑',
        !permission.download && '下载',
        !permission.upload && '上传',
        !permission.uploadOverwrite && '允许覆盖上传',
      ].filter(Boolean)
      return missing.length
        ? `当前文件为只读：缺少${missing.map((name) => `「${name}」`).join('、')}权限。请联系管理员在「用户管理 → 对应用户 → 存储源授权」中检查当前存储源的权限。`
        : ''
    },
    favoriteEnabled: (state) => Boolean(state.globalConfig?.favoriteEnabled ?? true),
    userPermission: (state): StoragePermission => {
      const originPermission = state.folderConfig.permission
      const pathLink = state.globalConfig.showPathLink && originPermission.generateLink
      const shortLink = state.globalConfig.showShortLink && originPermission.generateShortLink
      const download = originPermission.download
      return {
        open: true,
        preview: originPermission.preview,
        download: download,
        copyDownloadLink: download && originPermission.copyDownloadLink,
        rename: originPermission.rename,

        link: pathLink || shortLink,
        pathLink: pathLink,
        shortLink: shortLink,
        bothLink: pathLink && shortLink,

        copy: originPermission.copy,
        move: originPermission.move,
        delete: originPermission.delete,
        upload: originPermission.upload,
        uploadOverwrite: originPermission.upload && originPermission.uploadOverwrite,
        textEdit: originPermission.textEdit,
        onlyOfficeEdit: originPermission.onlyOfficeEdit,
        uploadFolder: originPermission.upload && originPermission.newFolder,
        newFile: originPermission.upload && originPermission.newFile,
        search: originPermission.search,
        newFolder: originPermission.newFolder,
        batchDownload: download && originPermission.batchDownload,
        packageDownload: originPermission.download && originPermission.packageDownload,
        createShareLink: originPermission.createShareLink,
        customShareKey: originPermission.customShareKey,
        customShortLinkKey: originPermission.customShortLinkKey,
        ignoreShareFolderPassword:
          !state.globalConfig.demoSite && originPermission.ignoreShareFolderPassword,
      }
    },
    permission(): StoragePermission {
      const permission = this.userPermission
      const statistics = selectStatistics.value
      const download = permission.download && statistics.isAllFile
      return {
        ...permission,
        open: statistics.isSingleSelectFolder,
        preview: permission.preview && statistics.isSingleSelectFile,
        download,
        copyDownloadLink: download && permission.copyDownloadLink,
        rename: permission.rename && statistics.isSingleSelect,
        link: permission.link && statistics.isAllFile,
        bothLink: permission.bothLink && statistics.isAllFile,
        batchDownload: download && permission.batchDownload,
      }
    },
  },
  actions: {
    updateUserRootPath(val: string) {
      this.user.rootPath = val
    },
    updateGlobalConfig(val: typeof this.globalConfig) {
      this.globalConfig = val
    },
    invalidateFolderConfig() {
      this.folderConfig = { ...emptyFolderConfig(), permission: { download: false } }
    },
    updateFolderConfig(val: typeof this.folderConfig) {
      this.folderConfig = val
    },
    updateLoginInfo(val: typeof this.loginInfo) {
      this.loginInfo = val
    },
    updateShareRuntime(val: Partial<ShareRuntime>) {
      this.shareRuntime = {
        shareKey: val.shareKey || '',
        storageKey: val.storageKey || '',
      }
    },
    clearShareRuntime() {
      this.shareRuntime = {
        shareKey: '',
        storageKey: '',
      }
    },
  },
})

export default useStorageConfigStore
