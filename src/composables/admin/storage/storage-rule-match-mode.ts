import { normalizeAbsolutePath } from '~/utils'

export type StorageRuleMatchMode =
  | 'ROOT_ONLY'
  | 'FOLDER_ONLY'
  | 'FOLDER_AND_CHILDREN'
  | 'FOLDER_AND_DESCENDANTS'
  | 'FOLDER_NAME_CONTAINS'
  | 'FILE_EXTENSION'
  | 'CUSTOM_GLOB'

export interface StorageRuleMatchModeOption {
  value: StorageRuleMatchMode
  label: string
  help: string
}

export interface StorageRuleShape {
  expression?: string
  matchMode?: StorageRuleMatchMode
  matchTarget?: string
}

export interface GlobPreviewSegment {
  text: string
  type: '' | 'star' | 'slash'
}

const CUSTOM_GLOB_TOKENS = /[?{}[\]]/
const KEYWORD_TOKENS = /[/*?{}[\]]/
const EXTENSION_TOKENS = /[/*?{}[\].]/
const FOLDER_NAME_CONTAINS_PATTERN = /^\/(?:\*\*\/|\{,\*\*\/\})\*([^/*?{}[\]]+)\*\/\*\*$/
const FILE_EXTENSION_PATTERN = /^\/?(?:\*\*\/|\{,\*\*\/\})\*\.([^/*?{}[\].]+)$/

export const normalizeFolderPath = (path?: string): string => {
  return normalizeAbsolutePath(path, { backslashAsSeparator: true })
}

export const isRuleKeywordValid = (keyword?: string): boolean => {
  return Boolean(keyword && keyword.trim() && !KEYWORD_TOKENS.test(keyword))
}

export const normalizeFileExtension = (extension?: string): string => {
  return (extension || '').trim().replace(/^\.+/g, '')
}

export const isFileExtensionValid = (extension?: string): boolean => {
  const normalized = normalizeFileExtension(extension)
  return Boolean(normalized && !EXTENSION_TOKENS.test(normalized))
}

export const buildStorageRuleExpression = (
  matchMode?: StorageRuleMatchMode,
  matchTarget?: string,
  expression?: string
): string => {
  if (matchMode === 'CUSTOM_GLOB') {
    return expression || matchTarget || ''
  }

  if (matchMode === 'ROOT_ONLY') {
    return '/'
  }

  if (matchMode === 'FOLDER_NAME_CONTAINS') {
    const keyword = (matchTarget || '').trim()
    return keyword ? `/{,**/}*${keyword}*/**` : ''
  }

  if (matchMode === 'FILE_EXTENSION') {
    const extension = normalizeFileExtension(matchTarget)
    return extension ? `/{,**/}*.${extension}` : ''
  }

  const path = normalizeFolderPath(matchTarget)
  if (matchMode === 'FOLDER_ONLY') {
    return path
  }
  if (matchMode === 'FOLDER_AND_CHILDREN') {
    return path === '/' ? '/{,*}' : `${path}{,/*}`
  }
  if (matchMode === 'FOLDER_AND_DESCENDANTS') {
    return path === '/' ? '/**' : `${path}/**`
  }

  return expression || ''
}

export const parseStorageRuleExpression = (
  expression?: string,
  options: { enableFileExtension?: boolean } = {}
): Required<Pick<StorageRuleShape, 'matchMode' | 'matchTarget'>> => {
  if (!expression) {
    return { matchMode: 'CUSTOM_GLOB', matchTarget: '' }
  }

  if (expression === '/') {
    return { matchMode: 'ROOT_ONLY', matchTarget: '/' }
  }

  if (expression === '/{,*}') {
    return { matchMode: 'FOLDER_AND_CHILDREN', matchTarget: '/' }
  }

  if (expression.endsWith('{,/*}')) {
    const target = expression.slice(0, -5)
    if (target && !target.includes('*') && !CUSTOM_GLOB_TOKENS.test(target)) {
      return { matchMode: 'FOLDER_AND_CHILDREN', matchTarget: normalizeFolderPath(target) }
    }
    return customGlob(expression)
  }

  const folderNameContainsMatch = expression.match(FOLDER_NAME_CONTAINS_PATTERN)
  if (folderNameContainsMatch?.[1]) {
    return { matchMode: 'FOLDER_NAME_CONTAINS', matchTarget: folderNameContainsMatch[1] }
  }

  if (options.enableFileExtension) {
    const extensionMatch = expression.match(FILE_EXTENSION_PATTERN)
    if (extensionMatch?.[1]) {
      return { matchMode: 'FILE_EXTENSION', matchTarget: extensionMatch[1] }
    }
  }

  if (CUSTOM_GLOB_TOKENS.test(expression) || hasMidDoubleStar(expression)) {
    return customGlob(expression)
  }

  if (expression.endsWith('/**/') || expression.endsWith('/**')) {
    const target = expression.endsWith('/**/') ? expression.slice(0, -4) : expression.slice(0, -3)
    if (!target.includes('*')) {
      return { matchMode: 'FOLDER_AND_DESCENDANTS', matchTarget: normalizeFolderPath(target) }
    }
    return customGlob(expression)
  }

  if (expression.endsWith('/*')) {
    const target = expression.slice(0, -2)
    if (!target.includes('*')) {
      return { matchMode: 'FOLDER_AND_CHILDREN', matchTarget: normalizeFolderPath(target) }
    }
    return customGlob(expression)
  }

  if (!expression.includes('*')) {
    return { matchMode: 'FOLDER_ONLY', matchTarget: normalizeFolderPath(expression) }
  }

  return customGlob(expression)
}

export const normalizeStorageRule = <T extends StorageRuleShape>(
  rule: T,
  options: { enableFileExtension?: boolean } = {}
): T & Required<Pick<StorageRuleShape, 'matchMode' | 'matchTarget'>> => {
  if (rule.matchMode) {
    return {
      ...rule,
      matchTarget:
        rule.matchTarget ?? parseStorageRuleExpression(rule.expression, options).matchTarget,
    } as T & Required<Pick<StorageRuleShape, 'matchMode' | 'matchTarget'>>
  }

  return {
    ...rule,
    ...parseStorageRuleExpression(rule.expression, options),
  } as T & Required<Pick<StorageRuleShape, 'matchMode' | 'matchTarget'>>
}

export const getStorageRuleModeLabel = (
  matchMode: StorageRuleMatchMode | undefined,
  options: StorageRuleMatchModeOption[]
): string => {
  const option = options.find((item) => item.value === matchMode)
  return option?.label || '未知模式'
}

export const buildGlobPreviewSegments = (expression: string): GlobPreviewSegment[] => {
  if (!expression) return []
  const segments: GlobPreviewSegment[] = []
  let buffer = ''
  const flush = () => {
    if (buffer) {
      segments.push({ text: buffer, type: '' })
      buffer = ''
    }
  }

  for (const ch of expression) {
    if (ch === '*') {
      flush()
      segments.push({ text: '*', type: 'star' })
    } else if (ch === '/') {
      flush()
      segments.push({ text: '/', type: 'slash' })
    } else {
      buffer += ch
    }
  }
  flush()
  return segments
}

const customGlob = (
  expression: string
): Required<Pick<StorageRuleShape, 'matchMode' | 'matchTarget'>> => {
  return { matchMode: 'CUSTOM_GLOB', matchTarget: expression }
}

const hasMidDoubleStar = (expression: string): boolean => {
  return expression.includes('**') && !expression.endsWith('/**') && !expression.endsWith('/**/')
}
