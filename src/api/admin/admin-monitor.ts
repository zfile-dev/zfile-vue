import axios from '~/http/request'
import { readEventStream } from '~/http/event-stream'
import type { MonitorInfo, MonitorTrendPoint } from '~/types/admin/monitor'

export const getMonitorInfoReq = (signal?: AbortSignal): Promise<ApiResponse<MonitorInfo>> => {
  return axios({
    url: '/api/admin/monitor/info',
    method: 'get',
    config: { signal, timeout: 10000, showDefaultMsg: false },
  })
}

export const subscribeMonitorReq = (
  interval: number,
  snapshot: boolean,
  signal: AbortSignal,
  onEvent: (_event: string, _data: string) => void
) => readEventStream('/api/admin/monitor/stream', { interval, snapshot }, signal, onEvent)

export type MonitorTrendRange = 'recent' | '1h' | '6h' | '24h' | 'all'

/** start 和 end 均为毫秒时间戳。 */
export interface MonitorTrendCustomRange {
  start: number
  end: number
}

/** 自定义区间优先于 range，区间完全超出保留期时返回空列表。 */
export const getMonitorTrendReq = (
  range: MonitorTrendRange,
  custom?: MonitorTrendCustomRange
): Promise<ApiResponse<MonitorTrendPoint[]>> => {
  const data = custom ? { start: custom.start, end: custom.end } : { range }
  return axios({
    url: '/api/admin/monitor/trend',
    method: 'get',
    data,
    config: {
      showDefaultMsg: false,
    },
  })
}

export const updateMonitorSettingReq = (enabled: boolean): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/admin/config/monitor-setting',
    method: 'put',
    data: { monitorEwmaEnabled: enabled },
  })
}

export interface DockerMountInfo {
  /** 挂载类型，如 bind / volume / tmpfs */
  type: string | null
  source: string | null
  destination: string | null
  /** 挂载模式，如 rw / ro / rw,z */
  mode: string | null
  readWrite: boolean | null
}

export type DockerMetadataUnavailableReason =
  | 'NOT_IN_CONTAINER'
  | 'SOCKET_UNAVAILABLE'
  | 'CONTAINER_ID_UNRESOLVED'
  | 'QUERY_FAILED'

/** 无法读取容器元数据时仍返回 HTTP 200，通过 available 和 error 判断结果；时间字段为 ISO 8601。 */
export interface DockerMetadata {
  available: boolean
  socketPath?: string | null
  containerId?: string | null
  /** 镜像名（来自 Config.Image，含 tag 或 digest） */
  image?: string | null
  /** 容器名（已去掉前导 / 字符） */
  containerName?: string | null
  created?: string | null
  startedAt?: string | null
  status?: string | null
  running?: boolean | null
  healthStatus?: string | null
  restartPolicy?: string | null
  mounts?: DockerMountInfo[] | null
  unavailableReason?: DockerMetadataUnavailableReason | null
  error?: string | null
  hint?: string | null
}

export const getDockerMetaReq = (): Promise<ApiResponse<DockerMetadata>> => {
  return axios({
    url: '/api/admin/monitor/docker-meta',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}

/** 缺失构建信息时服务端以 'unknown' 填充；时间均为 Asia/Shanghai。 */
export interface BuildInfo {
  version: string
  gitCommitId: string
  gitCommitTime: string
  buildTime: string
}

export const getBuildInfoReq = (): Promise<ApiResponse<BuildInfo>> => {
  return axios({
    url: '/api/admin/monitor/build-info',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}
