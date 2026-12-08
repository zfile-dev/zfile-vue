import axios from '~/http/request'

export type DiagnosticStatus = 'HEALTHY' | 'WARNING' | 'FAILED' | 'SKIPPED'

/** 单项诊断的执行阶段，仅 FINISHED 阶段的 status / message 有值 */
export type DiagnosticItemState = 'PENDING' | 'RUNNING' | 'FINISHED'

export type DiagnosticTaskStatus = 'RUNNING' | 'COMPLETED' | 'CANCELLED'

export interface DiagnosticItemResult {
  key: string
  category: string
  name: string
  state: DiagnosticItemState
  status?: DiagnosticStatus
  message?: string
  costMs: number
  details: Record<string, string>
}

export interface SystemDiagnosticResult {
  taskId: string
  taskStatus: DiagnosticTaskStatus
  status: DiagnosticStatus
  startedAt: number
  checkedAt: number
  elapsedMillis: number
  totalCount: number
  finishedCount: number
  effectiveBackendAddress?: string
  browserOrigin?: string
  healthyCount: number
  warningCount: number
  failedCount: number
  skippedCount: number
  items: DiagnosticItemResult[]
}

export const startSystemDiagnosticReq = (
  browserOrigin: string
): Promise<ApiResponse<SystemDiagnosticResult>> =>
  axios({
    url: '/api/admin/diagnostics/start',
    method: 'post',
    data: { browserOrigin },
    config: { showDefaultMsg: false },
  })

/** 轮询进度也会续期客户端租约。 */
export const getSystemDiagnosticProgressReq = (
  taskId: string
): Promise<ApiResponse<SystemDiagnosticResult>> =>
  axios({
    url: '/api/admin/diagnostics/progress',
    method: 'get',
    data: { taskId },
    config: { showDefaultMsg: false },
  })

/** 重试按最新配置运行指定项，并保留其他项的结果。 */
export const retrySystemDiagnosticReq = (
  taskId: string,
  keys: string[]
): Promise<ApiResponse<SystemDiagnosticResult>> =>
  axios({
    url: '/api/admin/diagnostics/retry',
    method: 'post',
    data: { taskId, keys },
    config: { showDefaultMsg: false },
  })

/** 停止任务后，未完成项会标记为已跳过。 */
export const cancelSystemDiagnosticReq = (
  taskId: string
): Promise<ApiResponse<SystemDiagnosticResult>> =>
  axios({
    url: '/api/admin/diagnostics/cancel',
    method: 'post',
    params: { taskId },
    config: { showDefaultMsg: false },
  })
