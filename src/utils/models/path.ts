import { strIsEmpty } from '~/utils'

export const concatPath = (...paths: (string | null | undefined)[]): string => {
  let result: string | null = null
  for (let path of paths) {
    if (!path) {
      continue
    }
    if (result === null) {
      result = path
      continue
    }
    result = result + '/' + path
  }
  if (result === null) {
    return ''
  }
  return removeDuplicateSeparator(result)
}

export const concatPathAndEncodeAll = (...paths: (string | null | undefined)[]): string => {
  return encodeAllIgnoreSlashes(concatPath(...paths))
}

export const removeDuplicateSeparator = (path: string): string => {
  let result = ''

  if (path.indexOf('http://') === 0) {
    result = 'http://'
  } else if (path.indexOf('https://') === 0) {
    result = 'https://'
  }

  for (let i = result.length; i < path.length - 1; i++) {
    let current = path.charAt(i)
    let next = path.charAt(i + 1)
    if (!(current === '/' && next === '/')) {
      result += current
    }
  }
  result += path.charAt(path.length - 1)
  return result
}

export const getParentPath = (path: string | null | undefined): string => {
  const parts = (path || '/').split('/').filter(Boolean)
  parts.pop()
  return parts.length ? `/${parts.join('/')}` : '/'
}

export interface NormalizeAbsolutePathOptions {
  emptyAs?: '/' | ''
  backslashAsSeparator?: boolean
}

export const stripTrailingSlash = (path: string | null | undefined): string => {
  return (path ?? '').replace(/\/+$/, '')
}

export const normalizeAbsolutePath = (
  path: string | null | undefined,
  options: NormalizeAbsolutePathOptions = {}
): string => {
  const { emptyAs = '/', backslashAsSeparator = false } = options
  let value = (path ?? '').trim()
  if (backslashAsSeparator) {
    value = value.replace(/\\/g, '/')
  }
  value = value.replace(/\/+/g, '/')
  if (!value) {
    return emptyAs
  }
  const absolute = value.startsWith('/') ? value : `/${value}`
  return stripTrailingSlash(absolute) || '/'
}

export const getPathBaseName = (path: string | null | undefined, rootLabel = '根目录'): string => {
  return (path || '/').split('/').filter(Boolean).pop() || rootLabel
}

export const formatPathForDisplay = (
  path: string | null | undefined,
  rootLabel = '根目录'
): string => {
  return !path || path === '/' ? rootLabel : path
}

export const encodeAllIgnoreSlashes = (str: string): string => {
  if (strIsEmpty(str)) {
    return ''
  }

  let result = ''
  let prevIndex = -1

  for (let i = 0; i < str.length; i++) {
    const c = str.charAt(i)
    if (c === '/') {
      if (prevIndex < i) {
        let subStr = str.substring(prevIndex + 1, i)
        result += encodeURIComponent(subStr)
        prevIndex = i
      }
      result += c
    }

    if (i === str.length - 1 && prevIndex < i) {
      let subStr = str.substring(prevIndex + 1, i + 1)
      result += encodeURIComponent(subStr)
    }
  }
  return result
}

function stableHash(input: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

export interface KkFileViewOptions {
  key?: string
  watermarkTxt?: string
  forceUpdatedCache?: boolean
}

export function buildKkFileViewUrl(
  file: { name?: string; url?: string; path?: string; time?: string },
  kkFileViewUrl: string,
  options: KkFileViewOptions = {}
): string | null {
  const originalFileName = file.name
  const fileUrl = file.url

  if (!kkFileViewUrl || !fileUrl || !originalFileName) {
    console.error('构建 kkFileView URL 失败：缺少必要参数。')
    return null
  }

  // 转码缓存依赖稳定的 fullfilename，文件更新时用修改时间使旧缓存失效。
  const lastDotIndex = originalFileName.lastIndexOf('.')
  const extension = lastDotIndex !== -1 ? originalFileName.substring(lastDotIndex) : ''
  const stableKey = file.path || fileUrl
  const safeFileName = `${stableHash(`${stableKey}|${file.time ?? ''}`)}${extension}`

  const separator = fileUrl.includes('?') ? '&' : '?'
  const urlToEncode = `${fileUrl}${separator}fullfilename=${safeFileName}`

  const encoder = new TextEncoder()
  const utf8Bytes = encoder.encode(urlToEncode)
  const byteString = String.fromCharCode(...utf8Bytes)
  const base64Url = btoa(byteString)

  const finalEncodedUrl = encodeURIComponent(base64Url)

  const params = new URLSearchParams()
  if (options.key) params.set('key', options.key)
  if (options.watermarkTxt !== undefined) params.set('watermarkTxt', options.watermarkTxt)
  if (options.forceUpdatedCache) params.set('forceUpdatedCache', 'true')
  const extraParams = params.toString()
  return `${kkFileViewUrl.replace(/\/+$/, '')}/onlinePreview?url=${finalEncodedUrl}${extraParams ? `&${extraParams}` : ''}`
}

export const buildShareBasePath = (shareKey: string): string => {
  if (!shareKey) return '/share'
  try {
    return `/share/${encodeURIComponent(shareKey)}`
  } catch (e) {
    return `/share/${shareKey}`
  }
}
