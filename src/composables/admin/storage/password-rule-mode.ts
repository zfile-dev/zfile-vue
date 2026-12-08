import {
  buildStorageRuleExpression,
  getStorageRuleModeLabel,
  isRuleKeywordValid,
  normalizeStorageRule,
  type StorageRuleMatchMode,
  type StorageRuleMatchModeOption,
  type StorageRuleShape,
} from './storage-rule-match-mode'

export type PasswordMatchMode = Exclude<StorageRuleMatchMode, 'FILE_EXTENSION'>

export type PasswordMatchModeOption = StorageRuleMatchModeOption & {
  value: PasswordMatchMode
}

export interface PasswordRuleShape extends StorageRuleShape {
  matchMode?: PasswordMatchMode
}

export const PASSWORD_MATCH_MODE_OPTIONS: PasswordMatchModeOption[] = [
  { value: 'ROOT_ONLY', label: '仅根目录', help: '只保护存储源根目录' },
  { value: 'FOLDER_ONLY', label: '指定文件夹', help: '只保护该文件夹本身' },
  { value: 'FOLDER_AND_CHILDREN', label: '文件夹及直接子项', help: '保护该文件夹及其直接子项' },
  {
    value: 'FOLDER_AND_DESCENDANTS',
    label: '文件夹及全部子项',
    help: '保护该文件夹下的全部内容（推荐）',
  },
  {
    value: 'FOLDER_NAME_CONTAINS',
    label: '文件夹名包含',
    help: '保护名称包含关键词的文件夹及其子项',
  },
  { value: 'CUSTOM_GLOB', label: '自定义 Glob', help: '高级模式，保留复杂历史规则' },
]

export const isPasswordKeywordValid = isRuleKeywordValid

export const buildPasswordExpression = (
  matchMode?: PasswordMatchMode,
  matchTarget?: string,
  expression?: string
): string => buildStorageRuleExpression(matchMode, matchTarget, expression)

export const normalizePasswordRule = <T extends PasswordRuleShape>(
  rule: T
): T & Required<Pick<PasswordRuleShape, 'matchMode' | 'matchTarget'>> => {
  return normalizeStorageRule(rule) as T &
    Required<Pick<PasswordRuleShape, 'matchMode' | 'matchTarget'>>
}

export const getPasswordModeLabel = (matchMode?: PasswordMatchMode): string => {
  return getStorageRuleModeLabel(matchMode, PASSWORD_MATCH_MODE_OPTIONS)
}

export const getPasswordRuleSummary = (rule: PasswordRuleShape): string => {
  if (rule.matchMode === 'ROOT_ONLY') {
    return '/'
  }
  if (rule.matchMode === 'CUSTOM_GLOB') {
    return rule.expression || rule.matchTarget || ''
  }
  return rule.matchTarget || ''
}
