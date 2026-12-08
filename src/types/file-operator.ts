export type BatchOperatorResult = {
  name: string
  path: string
  success: boolean
  message?: string
  code?: string
  passwordPath?: string
}

export type NewFileResult = {
  name: string
  path: string
  fullPath: string
  size?: number
  time?: string
}

export type UploadConflictDecision = {
  path: string
  originalName: string
  name: string
  skipped: boolean
  renamed: boolean
}

export type UploadPrepareResult = {
  uploadUrl?: string
  path: string
  name: string
  finalPath: string
  finalName: string
  conflictStrategy?: string
  skipped: boolean
  renamed: boolean
}

export interface DownloadRow {
  name?: string
  path?: string
  url?: string
  downloadUrl?: string | null
  type?: string
  size?: number
  time?: string
  preview?: boolean | null
  icon?: string
  fileType?: string
  availablePreviewers?: Array<{ key: string; label?: string }>
  [key: string]: unknown
}
