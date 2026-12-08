export type UploadTransport = 'PROXY' | 'S3' | 'MICROSOFT' | 'UPYUN'

export type UploadTaskStatus = 'waiting' | 'uploading' | 'finished' | 'error' | 'conflict'

export type ConflictStrategy = 'overwrite' | 'skip' | 'rename' | 'failOnExist'

export interface UploadTask {
  index: number
  file: File
  name: string
  size: number
  loaded: number
  progress: number
  speed: string
  status: UploadTaskStatus
  paused?: boolean
  startTime: number
  endTime?: number
  msg?: string
  // 上传目标的基础路径（不包含 webkitRelativePath/dropUploadPath 的相对目录）
  uploadBasePath?: string
  uploadPath: string
  transport: UploadTransport
  isResumable: boolean
  isProxyUpload?: boolean
  silent?: boolean
  speedWindow?: Array<{ time: number; loaded: number }>
  conflictStrategy?: ConflictStrategy
  suggestedName?: string
  // 目标已存在同名目录(不可用文件覆盖)
  directoryConflict?: boolean
  skipped?: boolean
}

export interface UploadProgressPayload {
  loaded: number
  total: number
}

export interface UploadBatchFinishedTarget {
  storageKey: string
  path: string
}

export interface UploadBatchFinishedPayload {
  successTargets: UploadBatchFinishedTarget[]
  hasError: boolean
  finishedAt: number
}

export interface UploadAdapterHandle {
  pause?: () => void
  resume?: () => void
  cancel?: () => void
  complete?: () => void
  dispose?: () => void
}

export interface UploadAdapterContext {
  task: UploadTask
  file: File
  storageKey: string
  uploadPath: string
  adapterOptions?: Record<string, unknown>
  silent?: boolean
  onProgress: (_payload: UploadProgressPayload) => void
  onSuccess: () => void
  onError: (_err: unknown) => void
  logEvent: (_stage: string, _payload?: unknown) => void
  logError: (_stage: string, _payload?: unknown, _err?: unknown) => void
}

export type UploadAdapter = (
  _ctx: UploadAdapterContext
) => Promise<UploadAdapterHandle | void> | UploadAdapterHandle | void

export interface UploadConflictCheckItem {
  id: string
  path: string
  name: string
  size?: number
  type?: 'FILE' | 'FOLDER'
}

export interface UploadConflictCheckResult {
  id: string
  path: string
  name: string
  type?: 'FILE' | 'FOLDER'
  // 后端结果不回传 size，由前端从预检请求/任务补全，仅用于弹窗展示
  size?: number
  exists: boolean
  existingType?: 'FILE' | 'FOLDER'
  suggestedName?: string
  directoryConflict: boolean
  // 远端不存在，但与同批次其它待上传项重名（后端 reserveSuggestedName 已生成建议名）
  batchConflict?: boolean
  writable: boolean
  errorCode?: string
  message?: string
}

export interface UploadConflictResolution {
  id: string
  action: 'overwrite' | 'skip' | 'rename'
  finalName?: string
}

export type UploadServiceEventPayloads = {
  'task:enqueue': UploadTask
  'task:start': UploadTask
  'task:progress': { task: UploadTask; payload: UploadProgressPayload }
  'task:success': UploadTask
  'task:error': { task: UploadTask; error: unknown }
  'task:conflict': UploadTask
  'task:remove': UploadTask
  'task:cancel': UploadTask
  'queue:update': UploadTask[]
  'batch:finished': UploadBatchFinishedPayload
}
