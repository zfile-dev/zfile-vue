export interface FileSizeFormatOptions {
  zeroLabel?: string
}

export const fileSizeFormat = (bytes: number, options: FileSizeFormatOptions = {}): string => {
  if (bytes === -1) return '未知'
  if (!bytes || bytes < 0) return options.zeroLabel ?? '-'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return (bytes / Math.pow(k, i)).toFixed(2) + ' ' + sizes[i]
}

export const formatSpeed = (bytesPerSec?: number | null): string => {
  if (bytesPerSec === undefined || bytesPerSec === null) return '-'
  return `${fileSizeFormat(bytesPerSec)}/s`
}

export const fileSizeFilter = (
  row: { type: string; size?: number },
  _column: unknown,
  bytes?: number
): string => {
  if (row.type === 'BACK') return ''
  if (row.type === 'ROOT') return '-'
  if (row.type === 'FOLDER' && !row.size) return '-'
  if (bytes === undefined) return '-'
  if (bytes === 0) return '0 B'
  if (bytes === -1) return '未知'
  return fileSizeFormat(bytes)
}

export const getFileIconName = (file: {
  type: string
  name: string
  displayName?: string
  fileType?: string
}): string => {
  if (file.type === 'BACK' || file.type === 'FOLDER' || file.type === 'ROOT') {
    return file.type.toLowerCase()
  }

  const effectiveName = file.displayName || file.name
  const fileSuffix = getFileSuffix(effectiveName)

  const suffixIcon = constant.getFileIconName(fileSuffix)
  if (suffixIcon) {
    return suffixIcon
  }

  const previewIcon = file.fileType ? constant.getFileIconName(file.fileType) : null
  if (previewIcon) return previewIcon

  const fileType = getFileType(effectiveName)
  const categoryIcon = fileType ? constant.getFileIconName(fileType) : null
  if (categoryIcon) {
    return categoryIcon
  }

  return 'file'
}

export const getFileSuffix = (name: string): string => {
  const lastIndex = name.lastIndexOf('.')
  if (lastIndex === -1) {
    return 'other'
  }
  return name.substring(lastIndex + 1).toLowerCase()
}

export const getFileName = (name: string): string => {
  const lastIndex = name.lastIndexOf('/')
  if (lastIndex === -1) {
    return name
  }
  return name.substring(lastIndex + 1)
}

export const splitSuffixList = (raw: string | null | undefined): string[] => {
  return (raw || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export const getFileNameIgnoreExt = (name: string): string => {
  const lastIndex = name.lastIndexOf('.')
  if (lastIndex === -1) {
    return ''
  }
  return name.substring(0, lastIndex)
}

export const getFileType = (name: string): string | undefined => {
  let fileType: string | undefined
  const fileTypeMap = constant.fileTypeMap as Record<string, string[]>
  for (const key in fileTypeMap) {
    const suffix = getFileSuffix(name)
    if (fileTypeMap[key].indexOf(suffix) !== -1) {
      fileType = key
      break
    }
  }
  return fileType
}

interface Previewer {
  key: string
  name: string
  priority: number
}

export const PREVIEWER_PRIORITY_FALLBACK = 999

/** 自定义顺序按数值升序，缺项排末尾；内置优先级按降序。 */
export const sortPreviewersByPriority = <T extends { key: string; priority?: number }>(
  list: T[],
  priorityMap?: Record<string, number> | null
): T[] => {
  const sorted = [...list]
  if (priorityMap) {
    sorted.sort(
      (a, b) =>
        (priorityMap[a.key] ?? PREVIEWER_PRIORITY_FALLBACK) -
        (priorityMap[b.key] ?? PREVIEWER_PRIORITY_FALLBACK)
    )
  } else {
    sorted.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))
  }
  return sorted
}

export const getAvailablePreviewers = (name: string): Previewer[] => {
  const suffix = getFileSuffix(name)
  const previewers: Previewer[] = []
  const fileTypeMap = constant.fileTypeMap as Record<string, string[]>
  const previewerConfig = constant.previewerConfig as Record<string, Previewer>

  for (const key in fileTypeMap) {
    if (fileTypeMap[key].indexOf(suffix) !== -1) {
      const config = previewerConfig[key]
      if (config) {
        previewers.push({ ...config })
      }
    }
  }

  return sortPreviewersByPriority(previewers)
}

/** 返回带 data: 前缀的完整 URL。 */
export function fileToBase64(file: File) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.readAsDataURL(file)
    reader.onload = () => {
      resolve(reader.result)
    }
    reader.onerror = (error) => {
      reject(error)
    }
  })
}
