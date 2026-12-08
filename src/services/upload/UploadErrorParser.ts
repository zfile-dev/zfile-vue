import axios from 'axios'
import type { ConflictStrategy } from './types'

export const UPLOAD_CONFLICT_CODE = '41050'

type Dict = Record<string, unknown>
type AxiosLikeError = {
  config?: unknown
  response?: {
    status?: number
    statusText?: string
    data?: unknown
  }
  message?: string
  code?: string
}

type TusResponseLike = {
  getStatus?: () => unknown
  getBody?: () => unknown
}

const isDict = (value: unknown): value is Dict => {
  return typeof value === 'object' && value !== null
}

const getDetailText = (value: unknown): string => {
  if (!isDict(value)) {
    return ''
  }
  const detail = value.msg ?? value.message ?? value.error
  return typeof detail === 'string' ? detail : ''
}

const appendCodeToContext = (context: string[], value: unknown) => {
  if (!isDict(value)) {
    return
  }
  if (value.code !== undefined && value.code !== null && String(value.code).length > 0) {
    context.push(`code ${String(value.code)}`)
  }
}

const resolveAxiosLikeError = (value: unknown): AxiosLikeError | null => {
  if (typeof axios?.isAxiosError === 'function' && axios.isAxiosError(value)) {
    return value as AxiosLikeError
  }
  if (isDict(value) && value.name === 'AxiosError') {
    return value as AxiosLikeError
  }
  return null
}

const resolveTusResponseMsg = (value: unknown): string => {
  if (!isDict(value)) {
    return ''
  }

  const bodies: unknown[] = []

  const originalResponse = isDict(value.originalResponse)
    ? (value.originalResponse as TusResponseLike)
    : null
  if (originalResponse) {
    try {
      bodies.push(originalResponse.getBody?.())
    } catch (_) {
      return ''
    }
  }

  const response = isDict(value.response) ? value.response : null
  if (response) {
    bodies.push(response.data)
  }

  for (const body of bodies) {
    let data = body
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data)
      } catch (_) {
        continue
      }
    }
    const detail = getDetailText(data)
    if (detail) {
      return detail
    }
  }

  return ''
}

export function extractRequestOrigin(config: unknown): string {
  if (!isDict(config)) {
    return ''
  }

  const url = typeof config.url === 'string' ? config.url : ''
  const baseURL = typeof config.baseURL === 'string' ? config.baseURL : ''

  const resolveUrl = () => {
    if (baseURL) {
      if (url.startsWith('http')) {
        return url
      }
      try {
        return new URL(url, baseURL).toString()
      } catch (_) {
        try {
          if (typeof window !== 'undefined') {
            return new URL(url, window.location.origin).toString()
          }
        } catch (_) {
          return baseURL
        }
      }
    }

    if (url.startsWith('http')) {
      return url
    }

    if (typeof window !== 'undefined') {
      try {
        return new URL(url, window.location.origin).toString()
      } catch (_) {
        return ''
      }
    }

    return ''
  }

  try {
    const resolvedUrl = resolveUrl()
    if (!resolvedUrl) {
      return ''
    }
    return new URL(resolvedUrl).origin
  } catch (_) {
    return ''
  }
}

export function parseUploadError(err: unknown): string {
  if (!err) {
    return '上传失败：未知错误'
  }

  // 权限拒绝直接展示业务原因，HTTP/目标地址等诊断信息仍保留在原始错误中。
  if (extractBizCode(err) === '41018' && isDict(err)) {
    const response = isDict(err.response) ? err.response : err
    const data = typeof response.data === 'string' ? JSON.parse(response.data) : response.data
    if (isDict(data) && typeof data.msg === 'string' && data.msg) {
      return data.msg
    }
  }

  if (extractHttpStatus(err) === 413) {
    const backendMsg = resolveTusResponseMsg(err)
    if (backendMsg) {
      return backendMsg
    }
    return '上游服务限制了单次上传大小（HTTP 413），请减小分片大小后重试'
  }

  // 兼容 axios 拦截器直接 reject(response) 的场景（此时不是 AxiosError）
  if (isDict(err) && 'data' in err && 'config' in err) {
    const status = typeof err.status === 'number' ? err.status : undefined
    const statusText = typeof err.statusText === 'string' ? err.statusText : ''
    const data = err.data
    const context: string[] = []
    if (status) {
      context.push(`HTTP ${status}${statusText ? ` ${statusText}` : ''}`)
    }
    if (isDict(data)) {
      appendCodeToContext(context, data)
      const detail = getDetailText(data)
      const contextStr = context.length ? `（${context.join('，')}）` : ''
      return `上传失败${contextStr}${detail ? `：${detail}` : ''}`
    }
    if (typeof data === 'string') {
      const contextStr = context.length ? `（${context.join('，')}）` : ''
      return `上传失败${contextStr}：${data}`
    }
  }

  const axiosErr = resolveAxiosLikeError(err)
  if (axiosErr) {
    const targetOrigin = extractRequestOrigin(axiosErr.config)

    if (!axiosErr.response) {
      const message = typeof axiosErr.message === 'string' ? axiosErr.message : ''
      const lowerMessage = message.toLowerCase()
      if (axiosErr.code === 'ERR_NETWORK' || lowerMessage.includes('network error')) {
        return `上传失败：浏览器拦截了跨域请求或目标服务不可达${
          targetOrigin ? `（${targetOrigin}）` : ''
        }，请检查存储服务的跨域配置或网络状态`
      }
      return `上传失败：网络异常或目标服务无响应${targetOrigin ? `（${targetOrigin}）` : ''}`
    }

    const status = axiosErr.response.status
    const statusText = axiosErr.response.statusText
    const data = axiosErr.response.data

    const context: string[] = []
    if (status) {
      context.push(`HTTP ${status}${statusText ? ` ${statusText}` : ''}`)
    }
    if (targetOrigin) {
      context.push(`target ${targetOrigin}`)
    }

    let detail = ''
    if (data) {
      if (typeof data === 'string') {
        detail = data
      } else if (isDict(data)) {
        appendCodeToContext(context, data)
        detail = getDetailText(data)
        if (!detail) {
          try {
            detail = JSON.stringify(data)
          } catch (_) {
            detail = ''
          }
        }
      }
    }

    const contextStr = context.length ? `（${context.join('，')}）` : ''
    return `上传失败${contextStr}${detail ? `：${detail}` : ''}`
  }

  if (typeof err === 'string') {
    return err
  }

  if (isDict(err) && typeof err.message === 'string') {
    return `上传失败：${err.message}`
  }

  return '上传失败'
}

export function extractHttpStatus(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') {
    return undefined
  }
  const candidate = err as {
    status?: unknown
    response?: { status?: unknown }
    originalResponse?: unknown
  }
  const status = candidate.response?.status ?? candidate.status
  if (typeof status === 'number') {
    return status
  }

  const originalResponse = isDict(candidate.originalResponse)
    ? (candidate.originalResponse as TusResponseLike)
    : null
  if (!originalResponse || typeof originalResponse.getStatus !== 'function') {
    return undefined
  }
  try {
    const responseStatus = originalResponse.getStatus()
    return typeof responseStatus === 'number' ? responseStatus : undefined
  } catch (_) {
    return undefined
  }
}

export function extractBizCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') {
    return undefined
  }
  const candidate = err as {
    data?: { code?: unknown }
    response?: { data?: unknown }
  }
  let responseData = candidate.response?.data
  if (typeof responseData === 'string') {
    try {
      responseData = JSON.parse(responseData)
    } catch (_) {
      responseData = undefined
    }
  }
  const code = (responseData as { code?: unknown } | undefined)?.code ?? candidate.data?.code
  return code === undefined || code === null ? undefined : String(code)
}

export function isUploadConflictError(err: unknown, strategy?: ConflictStrategy): boolean {
  // 后端统一冲突码 41050 无歧义，任意策略下都判为冲突
  if (extractBizCode(err) === UPLOAD_CONFLICT_CODE) {
    return true
  }
  // 覆盖策略下的 HTTP 409/412 可能来自会话或配额错误，不应据此弹出文件名冲突提示。
  if (strategy === 'overwrite') {
    return false
  }
  // 直传/TUS 写入阶段的迟到冲突常以 HTTP 409(TUS/OneDrive)或 412(S3 ifNoneMatch)直接呈现, 无统一 JSON 码
  const status = extractHttpStatus(err)
  return status === 409 || status === 412
}
