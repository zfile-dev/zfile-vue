import type { StorageFilterRule } from '~/composables/admin/storage/storage-filter'
import {
  normalizeFileExtension,
  normalizeFolderPath,
  normalizeStorageRule,
  type StorageRuleMatchMode,
} from '~/composables/admin/storage/storage-rule-match-mode'
import type { StorageFilterMode } from '~/types/admin/storage-filter'

export type StorageFilterRuleKind = 'path' | 'extension' | 'name' | 'glob'

export type StorageFilterPathScope = Extract<
  StorageRuleMatchMode,
  'FOLDER_ONLY' | 'FOLDER_AND_CHILDREN' | 'FOLDER_AND_DESCENDANTS'
>

type TagType = 'info' | 'warning' | 'danger' | 'success'

export const STORAGE_FILTER_MODES: Array<{
  value: StorageFilterMode
  label: string
  short: string
  tagType: TagType
  effect: string
}> = [
  {
    value: 'hidden',
    label: '隐藏',
    short: '隐藏',
    tagType: 'info',
    effect: '列表和搜索里看不到，知道地址仍能打开和下载',
  },
  {
    value: 'disable_download',
    label: '隐藏并禁止下载',
    short: '禁止下载',
    tagType: 'warning',
    effect: '列表里看不到，也不能下载；命中目录时，目录里直接包含的文件也不能下载',
  },
  {
    value: 'inaccessible',
    label: '隐藏并禁止访问',
    short: '禁止访问',
    tagType: 'danger',
    effect: '列表里看不到，命中的目录打不开，命中的文件不能下载',
  },
]

export const STORAGE_FILTER_KIND_LABELS: Record<StorageFilterRuleKind, string> = {
  path: '路径规则',
  extension: '扩展名',
  name: '名称包含',
  glob: 'Glob 表达式',
}

export const STORAGE_FILTER_PATH_SCOPES: Array<{ value: StorageFilterPathScope; label: string }> = [
  { value: 'FOLDER_ONLY', label: '仅此路径' },
  { value: 'FOLDER_AND_CHILDREN', label: '此目录 + 下一层' },
  { value: 'FOLDER_AND_DESCENDANTS', label: '此目录 + 所有下层' },
]

const SUPPORTED_MATCH_MODES: StorageRuleMatchMode[] = [
  'FOLDER_NAME_CONTAINS',
  'FILE_EXTENSION',
  'FOLDER_ONLY',
  'FOLDER_AND_CHILDREN',
  'FOLDER_AND_DESCENDANTS',
  'CUSTOM_GLOB',
]

export const normalizeFilterRule = (rule: StorageFilterRule): StorageFilterRule => {
  const normalized = normalizeStorageRule(rule, { enableFileExtension: true })
  if (SUPPORTED_MATCH_MODES.includes(normalized.matchMode)) {
    return normalized
  }
  return { ...normalized, matchMode: 'CUSTOM_GLOB', matchTarget: normalized.expression }
}

export const getFilterRuleKind = (rule: StorageFilterRule): StorageFilterRuleKind => {
  switch (rule.matchMode) {
    case 'FILE_EXTENSION':
      return 'extension'
    case 'FOLDER_NAME_CONTAINS':
      return 'name'
    case 'FOLDER_ONLY':
    case 'FOLDER_AND_CHILDREN':
    case 'FOLDER_AND_DESCENDANTS':
      return 'path'
    default:
      return 'glob'
  }
}

export const getFilterModeMeta = (mode: string) =>
  STORAGE_FILTER_MODES.find((item) => item.value === mode) ?? STORAGE_FILTER_MODES[0]!

export const getPathScopeLabel = (matchMode?: StorageRuleMatchMode) =>
  STORAGE_FILTER_PATH_SCOPES.find((item) => item.value === matchMode)?.label ?? ''

export const describeFilterRuleTarget = (rule: StorageFilterRule): string => {
  const target = (rule.matchTarget || '').trim()
  switch (getFilterRuleKind(rule)) {
    case 'extension':
      return `所有 .${normalizeFileExtension(target)} 文件`
    case 'name':
      return `名称含「${target}」的文件和目录`
    case 'path':
      return normalizeFolderPath(target)
    default:
      return rule.expression || target
  }
}

export const describePathScope = (scope: StorageFilterPathScope, path: string): string => {
  const name = path || '该路径'
  if (scope === 'FOLDER_ONLY') return `只有 ${name} 本身，其中的内容不受影响`
  if (scope === 'FOLDER_AND_CHILDREN') return `${name} 和它直接包含的文件、目录，更深的不受影响`
  return `${name} 和其中所有层级的内容`
}

export type StorageFilterWarningSegment = { text: string; code?: boolean }

export const getPathScopeWarning = (rule: StorageFilterRule): StorageFilterWarningSegment[] => {
  if (getFilterRuleKind(rule) !== 'path' || rule.mode !== 'inaccessible') return []
  const base = normalizeFolderPath((rule.matchTarget || '').trim()).replace(/\/$/, '') || '/目录'
  if (rule.matchMode === 'FOLDER_ONLY') {
    return [
      { text: '只限制 ' },
      { text: base, code: true },
      { text: ' 本身，里面的内容（如 ' },
      { text: `${base}/**`, code: true },
      { text: '）不受限制，知道地址仍能访问。' },
    ]
  }
  if (rule.matchMode === 'FOLDER_AND_CHILDREN') {
    return [
      { text: '只限制 ' },
      { text: base, code: true },
      { text: ' 和下一层，更深的内容（如 ' },
      { text: `${base}/xxx/**`, code: true },
      { text: '）不受限制，知道地址仍能访问。' },
    ]
  }
  return []
}

export const hasEffectiveTime = (
  rule: Pick<StorageFilterRule, 'effectiveStartTime' | 'effectiveEndTime'>
) => Boolean(rule.effectiveStartTime || rule.effectiveEndTime)
