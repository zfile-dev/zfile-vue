export interface LogFileDescriptor {
  fileKey: string
  fileName: string
  sizeBytes: number | null
  lastModified: number | null
}

export interface LogLevelsResult {
  levels: string[]
  loggers: Array<{ name: string; level: string }>
}

export interface LogContentResult {
  fileKey: string
  fromOffset: number | null
  nextOffset: number | null
  lines: string[]
  hasMore: boolean | null
}

export type LogLevelName = 'TRACE' | 'DEBUG' | 'INFO' | 'WARN' | 'ERROR'

export interface LogEntry {
  id: number
  time: string
  level: LogLevelName | null
  logger: string
  thread: string
  traceId: string
  user: string
  ip: string
  message: string
  stack: string[]
}

export interface LogLogger {
  name: string
  level: string
}
