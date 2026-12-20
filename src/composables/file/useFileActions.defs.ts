import type { Component } from 'vue'
import IconEyeOutline from '~icons/mdi/eye-outline'
import IconFolderOpenOutline from '~icons/mdi/folder-open-outline'
import IconDownloadOutline from '~icons/mdi/download-outline'
import IconBatchDownload from '~icons/icon-park-outline/download-four'
import IconPackageDownload from '~icons/ci/download-package'
import IconLinkPlus from '~icons/mdi/link-plus'
import IconShareVariant from '~icons/mdi/share-variant'
import IconRenameOutline from '~icons/mdi/rename-outline'
import IconFolderMoveOutline from '~icons/mdi/folder-move-outline'
import IconContentCopy from '~icons/mdi/content-copy'
import IconTrash from '~icons/solar/trash-bin-minimalistic-bold'
import IconFolderPlus from '~icons/lucide/folder-plus'
import IconFileUpload from '~icons/ci/file-upload'
import IconReload from '~icons/mdi/reload'
import IconRefresh from '~icons/mdi/folder-refresh-outline'
import IconViewDashboard from '~icons/mdi/view-dashboard-outline'
import IconViewList from '~icons/mdi/view-list-outline'
import IconViewGrid from '~icons/mdi/view-grid-outline'
import IconImageMultiple from '~icons/mdi/image-multiple-outline'
import IconCogOutline from '~icons/mdi/cog-outline'
import IconClockOutline from '~icons/mdi/clock-outline'
import IconDatabaseOutline from '~icons/mdi/database-outline'
import IconFileDocumentOutline from '~icons/mdi/file-document-outline'
import IconCloseCircleOutline from '~icons/mdi/close-circle-outline'
import IconLinkVariant from '~icons/mdi/link-variant'
import IconLink from '~icons/mdi/link'
import IconLinkBoxVariant from '~icons/mdi/link-box-variant-outline'
import IconPlayCircle from '~icons/mdi/play-circle-outline'
import IconMusicNote from '~icons/mdi/music-note-outline'
import IconImageOutline from '~icons/mdi/image-outline'
import IconFilePdf from '~icons/mdi/file-pdf-box'
import IconTextBox from '~icons/mdi/text-box-outline'
import IconFileWord from '~icons/mdi/file-word-box-outline'
import IconFileExcel from '~icons/mdi/file-excel-box-outline'
import IconFilePowerpoint from '~icons/mdi/file-powerpoint-box-outline'
import IconLanguageMarkdown from '~icons/mdi/language-markdown-outline'
import IconCodeJson from '~icons/mdi/code-json'
import IconCubeOutline from '~icons/mdi/cube-outline'
import IconFileFind from '~icons/mdi/file-find-outline'
import IconStar from '~icons/mdi/star'
import IconStarOutline from '~icons/mdi/star-outline'
import useFileDataStore from '~/stores/file-data'
import type useFavorite from '~/composables/file/useFavorite'
import useSetting from '~/composables/header/useSetting'
import type { FileSearchState } from '~/types/extension'
import type { ActionCtx, ActionDef, ActionMode, ActionSubItem } from './useFileActions.types'

const PREVIEWER_ICON_MAP: Record<string, Component> = {
  video: IconPlayCircle,
  audio: IconMusicNote,
  image: IconImageOutline,
  pdf: IconFilePdf,
  text: IconTextBox,
  office: IconFileWord,
  three3d: IconCubeOutline,
  kkfileview: IconFileFind,
}

export interface ActionDefsEnv {
  mode: ActionMode
  proAuthorized: Readonly<Ref<boolean>>
  showSearchResult: FileSearchState['showSearchResult']
  zfileSettingCache: ReturnType<typeof useSetting>['zfileSettingCache']
  fileDataStore: ReturnType<typeof useFileDataStore>
  favorite: ReturnType<typeof useFavorite>
}

const isTransferSelection = (ctx: ActionCtx) =>
  ctx.selectStatistics.isSelected &&
  ctx.selectRows.every((item) => item.type === 'FILE' || item.type === 'FOLDER')

const hasSelectedFile = (ctx: ActionCtx) => ctx.selectRows.some((item) => item.type === 'FILE')

const hasSelectedFolder = (ctx: ActionCtx) => ctx.selectRows.some((item) => item.type === 'FOLDER')

export function createActionDefs(env: ActionDefsEnv): ActionDef[] {
  const { zfileSettingCache, fileDataStore, favorite, proAuthorized } = env
  const { showSearchResult } = env
  return [
    {
      key: 'open',
      label: (ctx) => (ctx.mode === 'mobile' && ctx.selectRow?.type === 'FILE' ? '预览' : '打开'),
      icon: (ctx: ActionCtx) =>
        ctx.mode === 'mobile' && ctx.selectRow?.type === 'FILE'
          ? IconEyeOutline
          : IconFolderOpenOutline,
      shortcut: 'Enter',
      group: 'main',
      order: 10,
      modes: ['normal', 'mobile', 'share'],
      selectionVisible: (statistics) =>
        statistics.isSingleSelect && (env.mode === 'mobile' || !statistics.isAllFile),
      permissions: (statistics) =>
        statistics.isAllFile ? { keys: ['preview'] } : { keys: ['open'] },
      permissionExempt: (ctx) => ctx.selectRow?.type === 'ROOT',
      visible: (ctx) => {
        if (!ctx.selectRow) {
          return false
        }
        if (ctx.selectRow.type === 'ROOT') {
          return true
        }
        const isFile = ctx.selectRow.type === 'FILE'
        if (isFile) {
          return Boolean(ctx.permission.preview && ctx.selectRow.preview)
        }
        return ctx.selectRow.type === 'FOLDER'
      },
      handler: (ctx) => ctx.handlers.openRow(ctx.selectRow),
    },
    {
      key: 'openNewTab',
      label: '新标签打开',
      icon: IconFolderOpenOutline,
      group: 'main',
      order: 15,
      modes: ['normal'],
      selectionVisible: (statistics) => statistics.isSingleSelect && !statistics.isAllFile,
      permissions: { keys: ['open'] },
      permissionExempt: (ctx) => ctx.selectRow?.type === 'ROOT',
      visible: (ctx) => ctx.selectRow?.type === 'FOLDER' || ctx.selectRow?.type === 'ROOT',
      handler: (ctx) => ctx.handlers.openNewTab(ctx.selectRow),
    },
    {
      key: 'openInFolder',
      pro: true,
      label: '打开所在目录',
      icon: IconFolderOpenOutline,
      group: 'main',
      order: 16,
      modes: ['normal'],
      selectionVisible: (statistics) => statistics.isSingleSelect,
      visible: (ctx) => {
        return Boolean(
          proAuthorized.value &&
          showSearchResult.value &&
          ctx.selectRow?.path &&
          ctx.selectRow?.type !== 'BACK'
        )
      },
      handler: (ctx) => ctx.handlers.openInFolder(ctx.selectRow),
    },
    {
      key: 'preview',
      label: '预览',
      icon: IconEyeOutline,
      group: 'main',
      order: 20,
      modes: ['normal', 'share'],
      selectionVisible: (statistics) => statistics.isSingleSelectFile,
      permissions: { keys: ['preview'] },
      visible: (ctx) => {
        return Boolean(ctx.selectRow?.preview)
      },
      handler: (ctx) => ctx.handlers.openRow(ctx.selectRow),
    },
    {
      key: 'openWith',
      label: '打开方式',
      icon: IconEyeOutline,
      group: 'main',
      order: 22,
      modes: ['normal', 'mobile', 'share'],
      selectionVisible: (statistics) => statistics.isSingleSelectFile,
      permissions: { keys: ['preview'] },
      visible: (ctx) => {
        const previewers = ctx.selectRow?.availablePreviewers || []
        return previewers.length > 1
      },
      subMenu: true,
      getSubItems: (ctx) => {
        const previewers = ctx.selectRow?.availablePreviewers || []
        return previewers.map((p) => ({
          key: `openWith_${p.key}`,
          label: p.name || p.label || p.key,
          icon: PREVIEWER_ICON_MAP[p.key],
          handler: () => ctx.handlers.openWith(p.key),
        }))
      },
    },
    {
      key: 'download',
      label: '下载',
      icon: IconDownloadOutline,
      group: 'main',
      order: 30,
      modes: ['normal', 'mobile', 'share'],
      selectionVisible: (statistics) => statistics.isSingleSelectFile,
      permissions: { keys: ['download'] },
      handler: (ctx) => {
        if (ctx.isShareMode) {
          return ctx.handlers.downloadShareFile()
        }
        ctx.handlers.downloadSingleFile()
      },
    },
    {
      key: 'batchDownload',
      pro: true,
      label: '批量下载',
      icon: IconBatchDownload,
      group: 'main',
      order: 40,
      modes: ['normal', 'mobile', 'share'],
      selectionVisible: (statistics) => statistics.isMultiSelect && statistics.isAllFile,
      visible: () => proAuthorized.value,
      permissions: { keys: ['download', 'batchDownload'] },
      handler: (ctx) => {
        if (ctx.isShareMode) {
          return ctx.handlers.batchDownloadShare()
        }
        ctx.handlers.batchDownloadFiles()
      },
    },
    {
      key: 'package',
      pro: true,
      label: '打包下载',
      icon: IconPackageDownload,
      group: 'main',
      order: 50,
      modes: ['normal', 'mobile', 'share'],
      selectionVisible: (statistics) => statistics.isSelected,
      visible: (ctx) => Boolean(proAuthorized.value && isTransferSelection(ctx)),
      permissions: { keys: ['download', 'packageDownload'] },
      handler: (ctx) => {
        if (ctx.isShareMode) {
          return ctx.handlers.packageDownloadShare()
        }
        ctx.handlers.packageDownloadFiles()
      },
    },
    {
      key: 'copyLink',
      label: '复制下载链接',
      icon: IconLinkPlus,
      group: 'main',
      order: 60,
      modes: ['normal', 'mobile', 'share'],
      selectionVisible: (statistics) => statistics.isSelected && statistics.isAllFile,
      permissions: { keys: ['copyDownloadLink'] },
      handler: (ctx) => {
        if (ctx.isShareMode) {
          return ctx.handlers.copyShareDownload()
        }
        ctx.handlers.copyDownloadLink()
      },
    },
    {
      key: 'favorite',
      label: (ctx) => (favorite.isRowFavorited(ctx.selectRow) ? '取消收藏' : '收藏'),
      icon: (ctx: ActionCtx) =>
        favorite.isRowFavorited(ctx.selectRow) ? IconStar : IconStarOutline,
      group: 'main',
      order: 65,
      scope: 'file',
      modes: ['normal', 'mobile'],
      selectionVisible: (statistics) => statistics.isSingleSelect,
      visible: (ctx) =>
        (ctx.globalConfig.favoriteEnabled ?? true) && favorite.canFavorite(ctx.selectRow),
      handler: (ctx) => ctx.handlers.toggleFavorite(ctx.selectRow),
    },
    {
      key: 'getLink',
      label: '获取链接',
      icon: IconLinkPlus,
      group: 'link',
      order: 70,
      modes: ['normal', 'mobile'],
      selectionVisible: (statistics) => statistics.isSelected && statistics.isAllFile,
      permissions: { keys: ['pathLink', 'shortLink', 'bothLink'], match: 'any' },
      subMenu: true,
      promotableSubItems: true,
      getSubItems: (ctx) => {
        const items: ActionSubItem[] = []
        if (ctx.permission.pathLink) {
          items.push({
            key: 'copyPathLink',
            label: '复制直链',
            permissions: { keys: ['pathLink'] },
            icon: IconContentCopy,
            handler: ctx.handlers.copyPathLinks,
          })
          items.push({
            key: 'pathLink',
            label: '获取直链',
            permissions: { keys: ['pathLink'] },
            icon: IconLinkVariant,
            handler: () => ctx.handlers.openGenerateLinkDialog('pathLink'),
          })
        }
        if (ctx.permission.shortLink) {
          items.push({
            key: 'shortLink',
            label: '生成短链',
            permissions: { keys: ['shortLink'] },
            icon: IconLink,
            handler: () => ctx.handlers.openGenerateLinkDialog('shortLink'),
          })
        }
        if (ctx.permission.bothLink) {
          items.push({
            key: 'bothLink',
            label: '同时获取',
            permissions: { keys: ['bothLink'] },
            icon: IconLinkBoxVariant,
            handler: () => ctx.handlers.openGenerateLinkDialog('all'),
          })
        }
        return items
      },
    },
    {
      key: 'share',
      label: '创建分享',
      icon: IconShareVariant,
      group: 'link',
      order: 100,
      modes: ['normal', 'mobile'],
      selectionVisible: (statistics) => statistics.isSelected,
      permissions: { keys: ['createShareLink'] },
      visible: isTransferSelection,
      handler: (ctx) => ctx.handlers.openCreateShareDialog(),
    },
    {
      key: 'rename',
      label: '重命名',
      icon: IconRenameOutline,
      shortcut: 'F2',
      group: 'manage',
      order: 110,
      modes: ['normal', 'mobile'],
      selectionVisible: (statistics) =>
        statistics.isSingleSelectFile || statistics.isSingleSelectFolder,
      permissions: { keys: ['rename'] },
      disabled: (ctx) =>
        ctx.selectStatistics.isSingleSelectFolder && ctx.metadata.supportRenameFolder === false,
      disabledReason: '当前存储源不支持重命名文件夹',
      handler: (ctx) => ctx.handlers.rename(),
    },
    {
      key: 'move',
      label: '移动',
      icon: IconFolderMoveOutline,
      group: 'manage',
      order: 120,
      modes: ['normal', 'mobile'],
      selectionVisible: (statistics) => statistics.isSelected,
      permissions: { keys: ['move'] },
      visible: isTransferSelection,
      disabled: (ctx) => hasSelectedFolder(ctx) && ctx.metadata.supportMoveFolder === false,
      disabledReason: '当前存储源不支持移动文件夹',
      handler: (ctx) => ctx.handlers.moveTo(),
    },
    {
      key: 'copy',
      label: '复制',
      icon: IconContentCopy,
      group: 'manage',
      order: 130,
      modes: ['normal', 'mobile'],
      selectionVisible: (statistics) => statistics.isSelected,
      permissions: { keys: ['copy'] },
      visible: isTransferSelection,
      // 混选时文件与文件夹会拆分请求，任一选中类型不受支持都应阻止整次操作。
      disabled: (ctx) =>
        (hasSelectedFile(ctx) && ctx.metadata.supportCopyFile === false) ||
        (hasSelectedFolder(ctx) && ctx.metadata.supportCopyFolder === false),
      disabledReason: (ctx) => {
        const fileUnsupported = hasSelectedFile(ctx) && ctx.metadata.supportCopyFile === false
        const folderUnsupported = hasSelectedFolder(ctx) && ctx.metadata.supportCopyFolder === false
        if (fileUnsupported && folderUnsupported) {
          return '当前存储源不支持复制文件和文件夹'
        }
        return folderUnsupported ? '当前存储源不支持复制文件夹' : '当前存储源不支持复制文件'
      },
      handler: (ctx) => ctx.handlers.copyTo(),
    },
    {
      key: 'delete',
      label: (ctx) => (ctx.selectRows.length > 0 ? `删除 (${ctx.selectRows.length})` : '删除'),
      icon: IconTrash,
      shortcut: 'Del',
      group: 'manage',
      order: 140,
      modes: ['normal', 'mobile'],
      selectionVisible: (statistics) => statistics.isSelected,
      permissions: { keys: ['delete'] },
      visible: isTransferSelection,
      handler: (ctx) => ctx.handlers.batchDelete(),
    },
    {
      key: 'newFolder',
      label: '新建文件夹',
      icon: IconFolderPlus,
      group: 'create',
      order: 150,
      scope: 'global',
      modes: ['normal', 'mobile'],
      permissions: { keys: ['newFolder'] },
      handler: (ctx) => ctx.handlers.newFolder(),
    },
    {
      key: 'newFile',
      label: '新建文件',
      icon: IconFileDocumentOutline,
      group: 'create',
      order: 155,
      scope: 'global',
      modes: ['normal', 'mobile'],
      permissions: { keys: ['newFile'] },
      subMenu: true,
      promotableSubItems: true,
      getSubItems: (ctx) => [
        {
          key: 'newFile_txt',
          label: '文本文档 (.txt)',
          icon: IconTextBox,
          handler: () => ctx.handlers.newFile(undefined, 'TXT'),
        },
        {
          key: 'newFile_markdown',
          label: 'Markdown (.md)',
          icon: IconLanguageMarkdown,
          handler: () => ctx.handlers.newFile(undefined, 'MARKDOWN'),
        },
        {
          key: 'newFile_json',
          label: 'JSON (.json)',
          icon: IconCodeJson,
          handler: () => ctx.handlers.newFile(undefined, 'JSON'),
        },
        {
          key: 'newFile_docx',
          label: 'Word 文档 (.docx)',
          icon: IconFileWord,
          handler: () => ctx.handlers.newFile(undefined, 'DOCX'),
        },
        {
          key: 'newFile_xlsx',
          label: 'Excel 表格 (.xlsx)',
          icon: IconFileExcel,
          handler: () => ctx.handlers.newFile(undefined, 'XLSX'),
        },
        {
          key: 'newFile_pptx',
          label: 'PPT 演示 (.pptx)',
          icon: IconFilePowerpoint,
          handler: () => ctx.handlers.newFile(undefined, 'PPTX'),
        },
      ],
    },
    {
      key: 'upload',
      label: '上传',
      icon: IconFileUpload,
      group: 'create',
      order: 160,
      scope: 'global',
      modes: ['normal', 'mobile'],
      permissions: { keys: ['upload', 'uploadFolder'], match: 'any' },
      handler: (ctx) => ctx.handlers.openUploadDialog(),
    },
    {
      key: 'view',
      label: '视图',
      icon: IconViewDashboard,
      group: 'view',
      order: 170,
      scope: 'global',
      modes: ['normal'],
      visible: () => true,
      subMenu: true,
      promotableSubItems: true,
      getSubItems: (_ctx) => [
        {
          key: 'view_table',
          label: '列表视图',
          icon: IconViewList,
          isActive: zfileSettingCache.value?.view?.type === 'table' && !fileDataStore.imgMode,
          handler: () => _ctx.handlers.switchViewType('table'),
        },
        {
          key: 'view_card',
          label: '网格视图',
          icon: IconViewGrid,
          isActive: zfileSettingCache.value?.view?.type === 'card' && !fileDataStore.imgMode,
          handler: () => _ctx.handlers.switchViewType('card'),
        },
        {
          key: 'view_gallery',
          label: '画廊模式',
          icon: IconImageMultiple,
          isActive: fileDataStore.imgMode,
          handler: () => _ctx.handlers.switchViewType('gallery'),
        },
      ],
    },
    {
      key: 'groupingMode',
      label: '分组模式',
      icon: IconViewDashboard,
      group: 'view',
      order: 172,
      scope: 'global',
      modes: ['normal'],
      visible: () => true,
      subMenu: true,
      promotableSubItems: true,
      getSubItems: (_ctx) => {
        const groupingEnabled = zfileSettingCache.value.grouping.enabled
        const groupingMode = zfileSettingCache.value.grouping.mode
        const subItems: ActionSubItem[] = [
          {
            key: 'grouping_none',
            label: '不分组',
            icon: IconCloseCircleOutline,
            isActive: !groupingEnabled,
            handler: () => _ctx.handlers.switchGroupingMode('none'),
          },
          {
            key: 'grouping_time',
            label: '按时间',
            icon: IconClockOutline,
            isActive: groupingEnabled && groupingMode === 'time',
            handler: () => _ctx.handlers.switchGroupingMode('time'),
          },
          {
            key: 'grouping_size',
            label: '按大小',
            icon: IconDatabaseOutline,
            isActive: groupingEnabled && groupingMode === 'size',
            handler: () => _ctx.handlers.switchGroupingMode('size'),
          },
          {
            key: 'grouping_type',
            label: '按类型',
            icon: IconFileDocumentOutline,
            isActive: groupingEnabled && groupingMode === 'type',
            handler: () => _ctx.handlers.switchGroupingMode('type'),
          },
        ]
        if (groupingEnabled) {
          subItems.push({
            key: 'grouping_include_folder',
            label: '包含文件夹',
            icon: IconFolderOpenOutline,
            isActive: zfileSettingCache.value.grouping.includeFolder,
            promotable: false,
            handler: () => _ctx.handlers.toggleGroupingIncludeFolder(),
          })
        }
        return subItems
      },
    },
    {
      key: 'openSetting',
      label: '打开设置',
      icon: IconCogOutline,
      group: 'global',
      order: 174,
      scope: 'global',
      modes: ['normal'],
      visible: () => true,
      handler: (ctx) => ctx.handlers.openSetting(),
    },
    {
      key: 'refreshDirectory',
      label: '刷新目录',
      icon: IconRefresh,
      group: 'global',
      order: 175,
      scope: 'global',
      modes: ['normal', 'share'],
      visible: () => true,
      handler: (ctx) => ctx.handlers.refreshDirectory(),
    },
    {
      key: 'reload',
      label: '刷新页面',
      icon: IconReload,
      group: 'global',
      order: 180,
      scope: 'global',
      modes: ['normal', 'share'],
      visible: () => true,
      handler: (ctx) => ctx.handlers.reload(),
    },
  ]
}
