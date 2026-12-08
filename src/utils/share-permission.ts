import type { SharePermission, SharePermissionKey } from '~/types/share'

export const SHARE_PERMISSION_OPTIONS: {
  key: SharePermissionKey
  label: string
  description: string
}[] = [
  { key: 'preview', label: '预览', description: '在线查看图片、视频和文档' },
  { key: 'download', label: '下载', description: '下载单个文件' },
  { key: 'batchDownload', label: '批量下载', description: '一次下载多个文件' },
  {
    key: 'packageDownload',
    label: '打包下载',
    description: '打包成压缩包下载',
  },
]

const DOWNLOAD_DEPENDENT_KEYS: SharePermissionKey[] = ['batchDownload', 'packageDownload']

export const createBrowseOnlySharePermission = (): SharePermission => ({
  preview: false,
  download: false,
  batchDownload: false,
  packageDownload: false,
})

export const isDownloadDependentSharePermission = (key: SharePermissionKey) =>
  DOWNLOAD_DEPENDENT_KEYS.includes(key)

export const updateSharePermission = (
  permission: SharePermission,
  key: SharePermissionKey,
  checked: boolean
): SharePermission => {
  const next = { ...permission, [key]: checked }
  if (key === 'download' && !checked) {
    DOWNLOAD_DEPENDENT_KEYS.forEach((dependentKey) => {
      next[dependentKey] = false
    })
  }
  if (isDownloadDependentSharePermission(key) && checked) {
    next.download = true
  }
  return next
}

export const isBrowseOnlySharePermission = (permission?: Partial<SharePermission> | null) =>
  !permission?.preview && !permission?.download

export const formatSharePermission = (permission?: Partial<SharePermission> | null) => {
  if (!permission) return '-'
  const labels = SHARE_PERMISSION_OPTIONS.filter((option) => permission[option.key]).map(
    (option) => option.label
  )
  return labels.length ? labels.join('、') : '仅浏览'
}
