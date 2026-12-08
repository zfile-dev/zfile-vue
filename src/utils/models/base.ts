export const isEmpty = (obj: unknown): boolean => {
  return typeof obj === 'undefined' || obj === null || obj === ''
}

export const strIsEmpty = (str: string | null | undefined): boolean => {
  return !str || str.length === 0
}

export const strIsNotEmpty = (str: string | null | undefined): boolean => {
  return !strIsEmpty(str)
}

export const convertStr = (value: string): boolean | null | unknown[] | string => {
  if (value === 'true') {
    return true
  } else if (value === 'false') {
    return false
  } else if (value === 'null') {
    return null
  } else if (value === '[]') {
    return []
  }
  return value
}

/** 后端动态参数表按字符串存储数字, el-input-number 等组件需要 number | null */
export const toNumberOrNull = (value: unknown): number | null => {
  if (value === '' || value === null || value === undefined) return null
  const n = Number(value)
  return Number.isNaN(n) ? null : n
}

export const getSize = (obj: unknown): number => {
  if (isEmpty(obj)) {
    return 0
  }
  if (Array.isArray(obj)) {
    return obj.length
  }
  if (typeof obj === 'object' && obj !== null) {
    return Object.keys(obj).length
  }
  return 0
}
