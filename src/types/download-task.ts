export interface DownloadFailureDiagnostics {
  errorName: string | null
  errorMessage: string | null
  httpStatus: number | null
  statusText: string | null
  durationMs: number
  failedAt: string
  stage: 'request' | 'read-zip' | 'folder'
}
