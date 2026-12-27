import { inject, provide, shallowReactive, ref, type InjectionKey } from 'vue'
import { byteSize, parseIcon, uploadSource } from './file-icon-assets'
import { mapAssets } from './file-icon-pack'
import type { FileIconConfig } from '~/types/file-icon'
import type { IconRow } from './file-icon-catalog'

export interface IconInput {
  source: string
  builtin: string
  night: string
  assigned: string
  light: string
  dark: string
}
export const iconRowId = (row: Pick<IconRow, 'group' | 'key'>) => row.group + ':' + row.key

// 临时引用和原始 SVG 只在显示设置页内有效，提交前统一替换成服务端返回的哈希。
export function createIconDrafts() {
  const assets = new Map<string, { source: string; light: string; dark: string; bytes: number }>()
  const invalid = shallowReactive(new Map<string, IconInput>())
  const revision = ref(0)
  let serial = 0
  function stage(source: string) {
    const parsed = parseIcon(source)
    for (const [key, entry] of assets) if (entry.source === parsed.source) return key
    const url = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
    const key = 'draft-' + String(++serial).padStart(58, '0')
    assets.set(key, {
      source: parsed.source,
      light: url(parsed.light),
      dark: url(parsed.dark),
      bytes: byteSize(parsed.source),
    })
    return key
  }
  function prune(config: FileIconConfig) {
    const used = new Set<string>()
    for (const rule of [...Object.values(config.icons), ...Object.values(config.extensions)]) {
      if (rule.light) used.add(rule.light)
      if (rule.dark) used.add(rule.dark)
    }
    for (const key of assets.keys()) if (!used.has(key)) assets.delete(key)
  }
  async function serialize(raw: string) {
    if (invalid.size) throw new Error('请先修正文件图标中的 SVG')
    const config: FileIconConfig = JSON.parse(raw)
    const result = await mapAssets(config, async (key) => {
      if (!key.startsWith('draft-')) return key
      const asset = assets.get(key)
      if (!asset) throw new Error('图标草稿已失效，请重新选择图标')
      return uploadSource(asset.source)
    })
    return JSON.stringify(result)
  }
  function reset() {
    invalid.clear()
    assets.clear()
    revision.value++
  }
  return {
    invalid,
    revision,
    stage,
    prune,
    serialize,
    reset,
    get: (key?: string) => (key ? assets.get(key) : undefined),
  }
}
const draftKey: InjectionKey<ReturnType<typeof createIconDrafts>> = Symbol('fileIconDrafts')
export function provideIconDrafts() {
  const drafts = createIconDrafts()
  provide(draftKey, drafts)
  return drafts
}
export const useIconDrafts = () => inject(draftKey, createIconDrafts, true)
