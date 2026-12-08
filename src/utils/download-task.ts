import type { DownloadFailureDiagnostics } from '~/types/download-task'
import type { FailedFileItem } from '~/stores/download-task'

export const DOWNLOAD_DIAGNOSTICS_MIN_MS = 5000
export const DOWNLOAD_DURATION_HELP =
  '从本文件开始处理到捕获失败，包含等待、读流与 ZIP 写入，不含排队时间'
export const DOWNLOAD_TIMEOUT_HINT = '可检查反向代理/CDN/WAF超时配置'
const TIMEOUT_CANDIDATES_SECONDS = [5, 10, 15, 19, 20, 30, 60, 90, 120, 125, 600]

export function captureDownloadFailure(
  error: unknown,
  startedAt: number,
  stage: DownloadFailureDiagnostics['stage'],
  response?: Pick<Response, 'status' | 'statusText'>
): DownloadFailureDiagnostics {
  const value = (typeof error === 'object' && error !== null ? error : {}) as {
    name?: unknown
    message?: unknown
    status?: number
    statusText?: string
    data?: { msg?: unknown }
    response?: { status?: number; statusText?: string }
  }
  const httpResponse = response ?? value.response ?? value
  const message = value.message ?? value.data?.msg ?? (typeof error === 'string' ? error : null)
  return {
    errorName: typeof value.name === 'string' ? value.name : null,
    errorMessage: typeof message === 'string' ? message : null,
    httpStatus: typeof httpResponse.status === 'number' ? httpResponse.status : null,
    statusText: typeof httpResponse.statusText === 'string' ? httpResponse.statusText : null,
    durationMs: Math.round(performance.now() - startedAt),
    failedAt: new Date().toISOString(),
    stage,
  }
}

export function getDownloadFailureReason(item: Pick<FailedFileItem, 'reason' | 'diagnostics'>) {
  const diagnostics = item.diagnostics
  if (!diagnostics) return item.reason
  if (diagnostics.errorName || diagnostics.errorMessage) {
    return [diagnostics.errorName, diagnostics.errorMessage].filter(Boolean).join(': ')
  }
  if (diagnostics.httpStatus !== null) {
    return [`HTTP ${diagnostics.httpStatus}`, diagnostics.statusText].filter(Boolean).join(' ')
  }
  return item.reason || '未提供错误信息'
}

export function showDownloadDiagnostics(diagnostics?: DownloadFailureDiagnostics) {
  return (
    !!diagnostics &&
    (diagnostics.durationMs >= DOWNLOAD_DIAGNOSTICS_MIN_MS ||
      diagnostics.errorName === 'TimeoutError' ||
      [408, 504, 524].includes(diagnostics.httpStatus ?? 0))
  )
}

export function getDownloadTimeoutHint(diagnostics?: DownloadFailureDiagnostics) {
  if (
    !diagnostics ||
    diagnostics.durationMs < DOWNLOAD_DIAGNOSTICS_MIN_MS ||
    diagnostics.stage !== 'request' ||
    diagnostics.httpStatus !== null ||
    diagnostics.errorName !== 'TypeError'
  ) {
    return ''
  }
  const seconds = diagnostics.durationMs / 1000
  const matches = TIMEOUT_CANDIDATES_SECONDS.some((value) => {
    const tolerance = Math.max(1, Math.min(2, value * 0.02))
    return Math.abs(seconds - value) <= tolerance
  })
  return matches ? DOWNLOAD_TIMEOUT_HINT : ''
}

export function formatDownloadDuration(ms: number) {
  if (ms < 1000) return `${Math.round(ms)} ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)} s`
  const tenths = Math.round(ms / 100)
  return `${Math.floor(tenths / 600)} min ${((tenths % 600) / 10).toFixed(1)} s`
}

export function formatDownloadFailureTime(iso: string, full = false) {
  const date = new Date(iso)
  return full
    ? `${date.toLocaleString('zh-CN', { hour12: false })} · ${iso}`
    : date.toLocaleTimeString('zh-CN', { hour12: false })
}
