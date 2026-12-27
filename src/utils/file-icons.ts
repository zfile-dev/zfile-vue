import type { FileIconConfig, FileIconRule } from '~/types/file-icon'

export const navigationIcons = ['folder', 'mount', 'root', 'back']
export const iconFamilies: Record<string, string> = {
  image: '图片',
  video: '视频',
  audio: '音频',
  archive: '压缩包',
  office: 'Office 文档',
  text: '文本与代码',
  exe: '应用与安装包',
  three3d: '3D 模型',
  pdf: 'PDF',
  file: '普通文件',
}

export function iconParent(key: string) {
  if (navigationIcons.includes(key) || Object.hasOwn(iconFamilies, key)) return undefined
  if (key === 'svg') return 'image'
  if (['doc', 'xls', 'ppt', 'csv'].includes(key)) return 'office'
  if (['apk', 'deb', 'rpm', 'dll'].includes(key)) return 'exe'
  return 'text'
}

export const emptyFileIcons = (): FileIconConfig => ({ version: 1, icons: {}, extensions: {} })

export const parseFileIcons = (raw?: string): FileIconConfig => {
  if (raw) {
    try {
      const config = JSON.parse(raw)
      if (config?.version === 1 && config.icons && config.extensions) return config
    } catch {
      // 图标配置损坏时仍需显示文件列表。
    }
  }
  return emptyFileIcons()
}

export const fileIconRule = (config: FileIconConfig, name: string, fileName?: string) => {
  if (fileName && !navigationIcons.includes(name)) {
    const dot = fileName.lastIndexOf('.')
    const suffix = fileName.slice(dot + 1).toLowerCase()
    if (dot >= 0 && Object.hasOwn(config.extensions, suffix)) return config.extensions[suffix]
  }
  return Object.hasOwn(config.icons, name) ? config.icons[name] : undefined
}

export function iconTarget(config: FileIconConfig, key: string, rule?: FileIconRule) {
  if (rule?.inherit) {
    key = rule.parent || iconParent(key) || key
    rule = config.icons[key]
  }
  return { name: key === 'text' ? 'file' : key, rule }
}

export function siteFileIcon(config: FileIconConfig, name: string, fileName?: string) {
  if (name === 'file' && fileName) {
    const dot = fileName.lastIndexOf('.')
    if (dot >= 0 && constant.fileTypeMap.text.includes(fileName.slice(dot + 1).toLowerCase()))
      name = 'text'
  }
  return iconTarget(config, name, fileIconRule(config, name, fileName))
}

export const resolveFileIcon = (name: string, rule: FileIconRule | undefined, dark: boolean) => {
  if (!rule) return { builtin: name }
  const hash = dark && rule.dark ? rule.dark : rule.light
  return { builtin: rule.builtin || name, hash }
}

export const fileIconUrl = (base: string, hash: string, dark = false) =>
  `${base}/api/site/file-icon/${hash}${dark ? '?dark=true' : ''}`
