import type { FileIconConfig } from '~/types/file-icon'
import { iconFamilies, iconTarget } from '~/utils/file-icons'

export function previewerIcon(config: FileIconConfig, key: string, dark: boolean) {
  // kkFileView 沿用 Office 分类图标，没有独立的图标分类。
  const family = key === 'kkfileview' ? 'office' : Object.hasOwn(iconFamilies, key) ? key : 'file'
  const { name, rule } = iconTarget(config, family, config.icons[family])
  return { name, preview: { rule, dark } }
}
