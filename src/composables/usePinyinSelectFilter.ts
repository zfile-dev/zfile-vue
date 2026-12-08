interface MatchConfig {
  ignoreCase: boolean
  splitByWhitespace: boolean
}

export interface PinyinSearchIndex {
  raw: string
  rawNoSpace: string
  full: string
  fullNoSpace: string
  initials: string
  initialsNoSpace: string
}

type MatchConfigInput = Partial<MatchConfig> | undefined
type PinyinFn = (typeof import('pinyin-pro'))['pinyin']

const DEFAULT_MATCH_CONFIG: Readonly<MatchConfig> = Object.freeze({
  ignoreCase: true,
  splitByWhitespace: true,
})

let pinyinPromise: Promise<PinyinFn> | null = null

const loadPinyin = async (): Promise<PinyinFn> => {
  if (!pinyinPromise) {
    console.info('[ZPinyinSelect] 首次拼音筛选，开始懒加载 pinyin-pro')
    pinyinPromise = import('pinyin-pro').then((module) => module.pinyin)
  }

  try {
    return await pinyinPromise
  } catch (error) {
    pinyinPromise = null
    throw error
  }
}

const normalizeText = (text: unknown, ignoreCase: boolean): string => {
  if (text == null) {
    return ''
  }
  const nextText = String(text)
  return ignoreCase ? nextText.toLowerCase() : nextText
}

const removeWhitespace = (text: string): string => text.replace(/\s+/g, '')

const splitKeyword = (keyword: string, splitByWhitespace: boolean): string[] => {
  if (!splitByWhitespace) {
    return [keyword]
  }
  return keyword.split(/\s+/).filter(Boolean)
}

const buildFallbackIndex = (rawLabel: unknown, ignoreCase: boolean): PinyinSearchIndex => {
  const raw = normalizeText(rawLabel, ignoreCase)
  const rawNoSpace = removeWhitespace(raw)
  return {
    raw,
    rawNoSpace,
    full: raw,
    fullNoSpace: rawNoSpace,
    initials: raw,
    initialsNoSpace: rawNoSpace,
  }
}

const mergeMatchConfig = (config: MatchConfigInput): MatchConfig => {
  return {
    ...DEFAULT_MATCH_CONFIG,
    ...(config || {}),
  }
}

export const buildPinyinSearchIndex = (
  rawLabel: unknown,
  config: MatchConfigInput = DEFAULT_MATCH_CONFIG
): Promise<PinyinSearchIndex> => {
  const mergedConfig = mergeMatchConfig(config)
  const { ignoreCase } = mergedConfig
  const sourceLabel = rawLabel == null ? '' : String(rawLabel)
  const raw = normalizeText(sourceLabel, ignoreCase)
  const rawNoSpace = removeWhitespace(raw)

  return loadPinyin()
    .then((pinyin) => {
      const full = normalizeText(
        pinyin(sourceLabel, {
          toneType: 'none',
          type: 'string',
          separator: '',
          nonZh: 'consecutive',
        }),
        ignoreCase
      )
      const initials = normalizeText(
        pinyin(sourceLabel, {
          toneType: 'none',
          type: 'string',
          separator: '',
          pattern: 'first',
          nonZh: 'consecutive',
        }),
        ignoreCase
      )

      return {
        raw,
        rawNoSpace,
        full,
        fullNoSpace: removeWhitespace(full),
        initials,
        initialsNoSpace: removeWhitespace(initials),
      }
    })
    .catch((error) => {
      console.warn('[usePinyinSelectFilter] 拼音索引构建失败，已降级原文匹配', {
        label: sourceLabel,
        error,
      })
      return buildFallbackIndex(sourceLabel, ignoreCase)
    })
}

const isTokenMatched = (token: string, searchIndex: PinyinSearchIndex): boolean => {
  const compactToken = removeWhitespace(token)
  if (!compactToken) {
    return true
  }
  return (
    searchIndex.raw.includes(token) ||
    searchIndex.rawNoSpace.includes(compactToken) ||
    searchIndex.full.includes(token) ||
    searchIndex.fullNoSpace.includes(compactToken) ||
    searchIndex.initials.includes(token) ||
    searchIndex.initialsNoSpace.includes(compactToken)
  )
}

export const isPinyinMatch = (
  keyword: unknown,
  searchIndex: PinyinSearchIndex,
  config: MatchConfigInput = DEFAULT_MATCH_CONFIG
): boolean => {
  const mergedConfig = mergeMatchConfig(config)
  const normalizedKeyword = normalizeText(keyword, mergedConfig.ignoreCase).trim()
  if (!normalizedKeyword) {
    return true
  }
  const tokens = splitKeyword(normalizedKeyword, mergedConfig.splitByWhitespace)
  return tokens.every((token) => isTokenMatched(token, searchIndex))
}

export const createPinyinMatcher = (config: MatchConfigInput = {}) => {
  const mergedConfig = mergeMatchConfig(config)
  const cache = new Map<string, Promise<PinyinSearchIndex>>()

  const getSearchIndex = (label: unknown): Promise<PinyinSearchIndex> => {
    const key = `${mergedConfig.ignoreCase ? '1' : '0'}:${label ?? ''}`
    const cachedIndex = cache.get(key)
    if (cachedIndex) {
      return cachedIndex
    }
    const newIndex = buildPinyinSearchIndex(label, mergedConfig)
    cache.set(key, newIndex)
    return newIndex
  }

  const isMatchKeyword = async (keyword: unknown, label: unknown): Promise<boolean> => {
    const searchIndex = await getSearchIndex(label)
    return isPinyinMatch(keyword, searchIndex, mergedConfig)
  }

  const clearCache = () => {
    cache.clear()
  }

  return {
    isMatchKeyword,
    clearCache,
    getCacheSize: () => cache.size,
  }
}
