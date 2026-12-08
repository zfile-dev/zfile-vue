export interface MonitorSystemInfo {
  osName: string
  osArch: string
  hostName: string | null
  cpuModel: string | null
  cpuCores: number
  cpuUsage: number | null
  totalMemory: number | null
  usedMemory: number | null
  memoryUsage: number | null
  systemUptime: number | null
}

export interface MonitorProcessInfo {
  pid: number
  appUptime: number
  processCpuUsage: number | null
  processMemory: number | null
}

export interface MonitorNetworkInfo {
  uploadSpeed: number | null
  downloadSpeed: number | null
}

export interface MonitorTrendPoint {
  time: number
  cpuUsage: number | null
  memoryUsage: number | null
  systemMemory?: number | null
  networkUploadSpeed: number | null
  networkDownloadSpeed: number | null
  processCpuUsage: number | null
  processMemoryUsage: number | null
  processMemory?: number | null
}

export interface MonitorInfo {
  system: MonitorSystemInfo
  process: MonitorProcessInfo
  network: MonitorNetworkInfo
  samplingWarning?: string | null
  samplingStopped: boolean
  trend: MonitorTrendPoint[]
}

export type MonitorTransport = 'connecting' | 'sse' | 'http' | 'stopped' | 'error'

export interface MonitorStreamErrorData {
  status: number
  message: string
}
