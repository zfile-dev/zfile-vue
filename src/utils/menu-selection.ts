import type { MenuSelectionScene } from '~/types/action-bar'
import type {
  ActionPermission,
  ActionPermissions,
  ActionSelectStatistics,
} from '~/composables/file/useFileActions.types'

export const menuSelectionScenes = [
  { key: 'singleFile', label: '单选文件', files: 1, folders: 0 },
  { key: 'multipleFiles', label: '多选文件', files: 2, folders: 0 },
  { key: 'singleFolder', label: '单选文件夹', files: 0, folders: 1 },
  { key: 'multipleFolders', label: '多选文件夹', files: 0, folders: 2 },
  { key: 'mixed', label: '文件与文件夹混选', files: 1, folders: 1 },
].map(({ key, label, files, folders }) => {
  const selected = files + folders
  const statistics: ActionSelectStatistics = {
    isSelected: selected > 0,
    isSingleSelect: selected === 1,
    isMultiSelect: selected > 1,
    isAllFile: files === selected,
    isAllFolder: folders === selected,
    isSingleSelectFile: selected === 1 && files === 1,
    isSingleSelectFolder: selected === 1 && folders === 1,
  }
  return { key: key as MenuSelectionScene, label, statistics }
})

const permissionLabels: Record<keyof ActionPermission, string> = {
  open: '打开',
  preview: '预览',
  download: '下载',
  batchDownload: '批量下载',
  packageDownload: '打包下载',
  copyDownloadLink: '复制链接',
  pathLink: '获取直链',
  shortLink: '获取短链',
  bothLink: '获取直链和短链',
  createShareLink: '创建分享',
  rename: '重命名',
  move: '移动',
  copy: '复制',
  delete: '删除',
  newFolder: '新建文件夹',
  newFile: '新建文件',
  upload: '上传文件',
  uploadFolder: '上传文件夹',
}

export const actionPermissionDeniedReason = (
  permission: ActionPermission,
  statistics: ActionSelectStatistics,
  permissions?: ActionPermissions
): string | undefined => {
  if (!permissions) return undefined
  const requirement = typeof permissions === 'function' ? permissions(statistics) : permissions
  const missing = requirement.keys.filter((key) => !permission[key])
  if (!missing.length || (requirement.match === 'any' && missing.length < requirement.keys.length))
    return undefined
  return `缺少${missing.map((key) => permissionLabels[key]).join(requirement.match === 'any' ? '或' : '、')}权限`
}
